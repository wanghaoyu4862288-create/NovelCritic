import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CALIBRATION_TARGETS,
  DIMENSIONS,
  RUBRIC,
  computeResult,
  dimensionBandFor,
  gradeForTotal,
  validateDimensionScores,
} from '../scripts/score.mjs';
import {
  appendReview,
  initHistory,
  listRecords,
  loadHistory,
  markReference,
} from '../scripts/history.mjs';
import {
  analyzeLadder,
  analyzeRepeat,
  analyzeVersions,
  loadReviewResult,
} from '../scripts/calibration.mjs';
import { validateSkill } from '../scripts/validate-skill.mjs';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = path.resolve(TEST_DIR, '..');

function linearScores(values) {
  return {
    plot_structure: values[0],
    character: values[1],
    narrative_rhythm: values[2],
    language: values[3],
    world_consistency: values[4],
    reading_experience: values[5],
  };
}

function baseScores(overrides = {}) {
  return { ...linearScores([17, 17, 13, 17, 12, 8]), ...overrides };
}

function makeResult(label, scores) {
  const result = computeResult(scores);
  return {
    label,
    scores: result.scores,
    total: result.total,
    grade: result.grade,
    grade_zh: result.grade_zh,
    raw: { label, scores: result.scores, total: result.total },
  };
}

function reviewRecord(overrides = {}) {
  return {
    review_id: 'r-1',
    chapter: 'Chapter 7',
    chapter_version: 'v1',
    reviewed_at: '2026-12-16T00:00:00Z',
    report_mode: 'standard',
    confidence: 'medium',
    review_mode: 'default',
    is_rereview: false,
    previous_review_id: null,
    scores: baseScores(),
    strengths: ['Concrete staging'],
    issues: ['Thin stakes'],
    scoring_basis: ['17/20 because the causal chain is clear but the cost is unspecified.'],
    ...overrides,
  };
}

test('rubric has six fixed dimensions summing to 100', () => {
  assert.equal(DIMENSIONS.length, 6);
  assert.equal(DIMENSIONS.reduce((sum, dimension) => sum + dimension.max, 0), 100);
  assert.deepEqual(
    DIMENSIONS.map((dimension) => [dimension.key, dimension.max]),
    [
      ['plot_structure', 20],
      ['character', 20],
      ['narrative_rhythm', 15],
      ['language', 20],
      ['world_consistency', 15],
      ['reading_experience', 10],
    ],
  );
  assert.equal(CALIBRATION_TARGETS.repeat_total_range, 3);
  assert.equal(CALIBRATION_TARGETS.repeat_dimension_range, 2);
});

test('computeResult sums the six scores and does not reweight', () => {
  const result = computeResult(baseScores());
  assert.equal(result.total, 84);
  assert.equal(result.grade, 'Good');
  assert.equal(result.grade_zh, '较好');
  assert.equal(result.scoring_method, RUBRIC.scoring_method);
  assert.equal(
    result.dimensions.reduce((sum, dimension) => sum + dimension.score, 0),
    result.total,
  );
  assert.deepEqual(
    result.dimensions.map((dimension) => [dimension.key, dimension.max]),
    DIMENSIONS.map((dimension) => [dimension.key, dimension.max]),
  );
});

test('perfect and minimum scores produce the expected totals', () => {
  assert.equal(computeResult(linearScores([20, 20, 15, 20, 15, 10])).total, 100);
  assert.equal(computeResult(linearScores([20, 20, 15, 20, 15, 10])).grade, 'Exceptional');
  assert.equal(computeResult(linearScores([0, 0, 0, 0, 0, 0])).total, 0);
  assert.equal(computeResult(linearScores([0, 0, 0, 0, 0, 0])).grade, 'Seriously deficient');
});

test('overall grade boundaries match the published bands', () => {
  assert.equal(gradeForTotal(100).label_zh, '极为优秀');
  assert.equal(gradeForTotal(95).label_zh, '极为优秀');
  assert.equal(gradeForTotal(94).label_zh, '优秀');
  assert.equal(gradeForTotal(90).label_zh, '优秀');
  assert.equal(gradeForTotal(89).label_zh, '良好');
  assert.equal(gradeForTotal(85).label_zh, '良好');
  assert.equal(gradeForTotal(84).label_zh, '较好');
  assert.equal(gradeForTotal(80).label_zh, '较好');
  assert.equal(gradeForTotal(79).label_zh, '合格偏上');
  assert.equal(gradeForTotal(75).label_zh, '合格偏上');
  assert.equal(gradeForTotal(74).label_zh, '基本合格');
  assert.equal(gradeForTotal(70).label_zh, '基本合格');
  assert.equal(gradeForTotal(69).label_zh, '存在明显不足');
  assert.equal(gradeForTotal(60).label_zh, '存在明显不足');
  assert.equal(gradeForTotal(59).label_zh, '存在严重问题');
  assert.equal(gradeForTotal(0).label_zh, '存在严重问题');
});

test('dimension bands match percentage boundaries', () => {
  assert.equal(dimensionBandFor(18, 20)?.label, 'Excellent');
  assert.equal(dimensionBandFor(17, 20)?.label, 'Good');
  assert.equal(dimensionBandFor(16, 20)?.label, 'Good');
  assert.equal(dimensionBandFor(14, 20)?.label, 'Competent');
  assert.equal(dimensionBandFor(12, 20)?.label, 'Weak');
  assert.equal(dimensionBandFor(11, 20)?.label, 'Seriously deficient');
  assert.equal(dimensionBandFor(14, 15)?.label, 'Excellent');
  assert.equal(dimensionBandFor(12, 15)?.label, 'Good');
  assert.equal(dimensionBandFor(11, 15)?.label, 'Competent');
  assert.equal(dimensionBandFor(9, 15)?.label, 'Weak');
  assert.equal(dimensionBandFor(8, 15)?.label, 'Seriously deficient');
  assert.equal(dimensionBandFor(9, 10)?.label, 'Excellent');
  assert.equal(dimensionBandFor(8, 10)?.label, 'Good');
  assert.equal(dimensionBandFor(7, 10)?.label, 'Competent');
  assert.equal(dimensionBandFor(6, 10)?.label, 'Weak');
  assert.equal(dimensionBandFor(5, 10)?.label, 'Seriously deficient');
});

test('score validation rejects missing, unknown, non-integer and out-of-range values', () => {
  const missing = baseScores();
  delete missing.plot_structure;
  assert.throws(() => validateDimensionScores(missing), /missing dimension/);
  assert.throws(() => validateDimensionScores({ ...baseScores(), extra: 1 }), /unknown dimension/);
  assert.throws(() => validateDimensionScores({ ...baseScores(), plot_structure: 17.5 }), /must be an integer/);
  assert.throws(() => validateDimensionScores({ ...baseScores(), plot_structure: 21 }), /between 0 and 20/);
  assert.throws(() => validateDimensionScores({ ...baseScores(), reading_experience: -1 }), /between 0 and 10/);
  assert.throws(() => validateDimensionScores({ ...baseScores(), character: '17' }), /must be an integer/);
  assert.throws(() => validateDimensionScores(null), /six dimension keys/);
});

test('score accepts a result-shaped object with a scores property', () => {
  const result = computeResult({ scores: baseScores() });
  assert.equal(result.total, 84);
});

test('history is append-only and validates totals', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'novelcritic-history-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const file = path.join(directory, 'evaluation_history.json');

  const first = appendReview(file, reviewRecord({ review_id: 'r-1' }), {
    now: '2026-12-16T00:00:00Z',
  });
  assert.equal(first.total, 84);
  assert.equal(first.grade, 'Good');
  const snapshotAfterFirst = loadHistory(file).records[0];

  const second = appendReview(file, reviewRecord({
    review_id: 'r-2',
    chapter_version: 'v2',
    is_rereview: true,
    previous_review_id: 'r-1',
    scores: baseScores({ plot_structure: 18 }),
  }), { now: '2026-12-17T00:00:00Z' });
  assert.equal(second.total, 85);

  const history = loadHistory(file);
  assert.equal(history.records.length, 2);
  assert.deepEqual(history.records[0], snapshotAfterFirst);
  assert.equal(history.records[1].is_rereview, true);
  assert.equal(history.records[1].previous_review_id, 'r-1');
  assert.equal(history.records[0].scores.plot_structure, 17);
});

test('history rejects duplicate IDs, wrong totals, duplicate review flags and unknown fields', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'novelcritic-history-errors-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const file = path.join(directory, 'evaluation_history.json');
  appendReview(file, reviewRecord({ review_id: 'r-1' }));

  assert.throws(
    () => appendReview(file, reviewRecord({ review_id: 'r-1' })),
    /already exists/,
  );
  assert.throws(
    () => appendReview(file, reviewRecord({ review_id: 'r-2', total: 99 })),
    /does not equal the six-dimension sum/,
  );
  assert.throws(
    () => appendReview(file, reviewRecord({ review_id: 'r-3', is_rereview: true, previous_review_id: 'r-missing' })),
    /does not exist/,
  );
  assert.throws(
    () => appendReview(file, reviewRecord({ review_id: 'r-4', unknown: 'x' })),
    /unknown review record field/,
  );
  assert.throws(
    () => appendReview(file, reviewRecord({ review_id: 'r-5', report_mode: 'brief' })),
    /report_mode/,
  );
  assert.throws(
    () => appendReview(file, reviewRecord({
      review_id: 'r-6',
      is_rereview: true,
      previous_review_id: 'r-1',
      scores: baseScores({ plot_structure: 18 }),
      grade: 'Excellent',
    })),
    /does not match the computed grade/,
  );
  assert.equal(loadHistory(file).records.length, 1);
});

test('history init refuses to overwrite and reference marking keeps scores intact', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'novelcritic-history-ref-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const file = path.join(directory, 'evaluation_history.json');
  initHistory(file, { book: 'Synthetic Book', now: '2026-12-16T00:00:00Z' });
  assert.throws(() => initHistory(file), /refusing to overwrite/);
  appendReview(file, reviewRecord({ review_id: 'r-1' }));
  const before = JSON.stringify(loadHistory(file).records);
  const reference = markReference(file, 'r-1', 'Voice baseline', { now: '2026-12-18T00:00:00Z' });
  assert.equal(reference.review_id, 'r-1');
  assert.equal(JSON.stringify(loadHistory(file).records), before);
  assert.equal(loadHistory(file).reference_chapters.length, 1);
  assert.equal(loadHistory(file).reference_chapters[0].reason, 'Voice baseline');
  assert.equal(listRecords(file).length, 1);
});

test('repeat calibration passes when ranges are within target', () => {
  const results = [
    makeResult('a', baseScores({ plot_structure: 16 })),
    makeResult('b', baseScores({ plot_structure: 17 })),
    makeResult('c', baseScores({ plot_structure: 18 })),
  ];
  const analysis = analyzeRepeat(results);
  assert.equal(analysis.passed, true);
  assert.equal(analysis.observed.totalRange, 2);
  assert.equal(analysis.observed.dimensionRange, 2);
  assert.equal(analysis.checks.textualCoherence, 'manual');
});

test('repeat calibration fails on an over-wide dimension range', () => {
  const results = [
    makeResult('a', baseScores({ plot_structure: 18 })),
    makeResult('b', baseScores({ plot_structure: 16 })),
    makeResult('c', baseScores({ plot_structure: 15 })),
  ];
  const analysis = analyzeRepeat(results);
  assert.equal(analysis.passed, false);
  assert.equal(analysis.checks.dimensionRange, false);
  assert.equal(analysis.observed.dimensionRange, 3);
});

test('repeat calibration requires at least three sessions', () => {
  assert.throws(
    () => analyzeRepeat([
      makeResult('a', baseScores()),
      makeResult('b', baseScores()),
    ]),
    /at least 3/,
  );
});

test('ladder calibration passes for a clear ranking with spread', () => {
  const analysis = analyzeLadder([
    makeResult('strong', linearScores([19, 19, 14, 19, 14, 9])),
    makeResult('mixed', linearScores([15, 15, 11, 15, 11, 7])),
    makeResult('weak', linearScores([9, 9, 7, 9, 7, 4])),
  ]);
  assert.equal(analysis.passed, true);
  assert.equal(analysis.observed.strictlyOrdered, true);
  assert.equal(analysis.observed.allInMiddleBand, false);
});

test('ladder calibration fails when all three scores sit inside the middle band', () => {
  const analysis = analyzeLadder([
    makeResult('strong', linearScores([18, 18, 13, 18, 12, 10])),
    makeResult('mixed', linearScores([17, 17, 13, 17, 12, 8])),
    makeResult('weak', linearScores([16, 16, 13, 16, 11, 8])),
  ]);
  assert.equal(analysis.passed, false);
  assert.equal(analysis.observed.strictlyOrdered, true);
  assert.equal(analysis.observed.allInMiddleBand, true);
});

test('version analysis reports signed deltas and does not declare an automatic pass', () => {
  const analysis = analyzeVersions([
    makeResult('A', linearScores([17, 17, 13, 17, 12, 8])),
    makeResult('B', linearScores([18, 18, 13, 18, 12, 9])),
  ]);
  assert.equal(analysis.passed, null);
  assert.equal(analysis.observed.totalDelta, 4);
  assert.equal(analysis.observed.dimensionDeltas.plot_structure, 1);
  assert.equal(analysis.observed.dimensionDeltas.narrative_rhythm, 0);
  assert.equal(analysis.observed.direction, 'second higher');
});

test('calibration result loading rejects a fake total', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'novelcritic-calibration-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const file = path.join(directory, 'result.json');
  fs.writeFileSync(file, JSON.stringify({
    label: 'fake',
    scores: baseScores(),
    total: 100,
  }));
  assert.throws(() => loadReviewResult(file), /does not equal the six-dimension sum/);
});

test('calibration loading tolerates a UTF-8 BOM', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'novelcritic-bom-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const file = path.join(directory, 'result.json');
  fs.writeFileSync(
    file,
    `\uFEFF${JSON.stringify({ label: 'bom-run', scores: baseScores() })}`,
    'utf8',
  );
  const result = loadReviewResult(file);
  assert.equal(result.total, 84);
  assert.equal(result.label, 'bom-run');
});

test('skill package passes structural validation', () => {
  const report = validateSkill(PACKAGE_ROOT);
  assert.deepEqual(report.errors, []);
  assert.equal(report.ok, true);
  assert.equal(report.stats.version, '0.1.0');
});
