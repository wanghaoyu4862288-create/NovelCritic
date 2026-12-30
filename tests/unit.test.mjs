import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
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
import {
  extractQuotedSpans,
  normalizeForQuoteMatch,
  verifyQuotes,
} from '../scripts/verify-quotes.mjs';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = path.resolve(TEST_DIR, '..');

function readPackageFile(relative) {
  return fs.readFileSync(path.join(PACKAGE_ROOT, relative), 'utf8');
}

function runCli(script, args = [], input) {
  return spawnSync(process.execPath, [path.join(PACKAGE_ROOT, 'scripts', script), ...args], {
    cwd: PACKAGE_ROOT,
    encoding: 'utf8',
    input,
    windowsHide: true,
  });
}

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

test('history notes require strings and failed appends leave existing records untouched', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'novelcritic-notes-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const file = path.join(directory, 'evaluation_history.json');
  const first = appendReview(file, reviewRecord({ review_id: 'r-1' }), {
    now: '2026-12-16T00:00:00Z',
  });
  const snapshot = JSON.stringify(loadHistory(file));

  for (const invalidNotes of [{ secret: true }, ['note'], 42, null]) {
    assert.throws(
      () => appendReview(file, reviewRecord({ review_id: 'r-invalid', notes: invalidNotes })),
      /"notes" must be a string/,
    );
  }
  assert.equal(JSON.stringify(loadHistory(file)), snapshot);
  assert.equal(loadHistory(file).records.length, 1);

  const second = appendReview(file, reviewRecord({ review_id: 'r-2', notes: '保留作者备注' }));
  assert.equal(second.notes, '保留作者备注');
  assert.deepEqual(loadHistory(file).records[0], first);
  assert.equal(loadHistory(file).records.length, 2);
});

test('hybrid review history uses the existing schema and does not alter earlier records', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'novelcritic-hybrid-history-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const file = path.join(directory, 'evaluation_history.json');
  const first = appendReview(file, reviewRecord({ review_id: 'r-default' }), {
    now: '2026-12-16T00:00:00Z',
  });
  const second = appendReview(file, reviewRecord({
    review_id: 'r-hybrid',
    report_mode: 'deep',
    review_mode: 'hybrid',
    is_rereview: true,
    previous_review_id: 'r-default',
  }), { now: '2026-12-18T00:00:00Z' });
  const history = loadHistory(file);

  assert.equal(history.records.length, 2);
  assert.deepEqual(history.records[0], first);
  assert.equal(second.review_mode, 'hybrid');
  assert.equal(second.report_mode, 'deep');
  assert.equal(second.scoring_method, first.scoring_method);
  assert.equal(second.total, 84);
  assert.equal(Object.values(second.scores).reduce((sum, score) => sum + score, 0), second.total);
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

test('calibration analyses reject unvalidated result-shaped objects', () => {
  const valid = makeResult('valid', baseScores());
  const forged = { ...makeResult('forged', baseScores()), total: 100 };

  assert.throws(
    () => analyzeRepeat([forged, makeResult('b', baseScores()), makeResult('c', baseScores())]),
    /does not equal the six-dimension sum/,
  );
  assert.throws(
    () => analyzeLadder([
      makeResult('strong', linearScores([19, 19, 14, 19, 14, 9])),
      forged,
      makeResult('weak', linearScores([9, 9, 7, 9, 7, 4])),
    ]),
    /does not equal the six-dimension sum/,
  );
  assert.throws(
    () => analyzeVersions([valid, forged]),
    /does not equal the six-dimension sum/,
  );
  const incomplete = { label: 'incomplete', scores: { plot_structure: 10 }, total: 10 };
  assert.throws(() => analyzeVersions([valid, incomplete]), /missing dimension/);
});

test('CLI tools reject empty input, unknown options and stray arguments with controlled errors', (t) => {
  const empty = runCli('score.mjs', [], '');
  assert.equal(empty.status, 1);
  assert.equal(empty.stdout, '');
  assert.match(empty.stderr, /^novelcritic score: no JSON input received/m);

  const malformed = runCli('score.mjs', [], '{not json');
  assert.equal(malformed.status, 1);
  assert.match(malformed.stderr, /novelcritic score: input is not valid JSON:/);

  const unknownScore = runCli('score.mjs', ['--bogus'], JSON.stringify(baseScores()));
  assert.equal(unknownScore.status, 1);
  assert.equal(unknownScore.stdout, '');
  assert.match(unknownScore.stderr, /unknown option: --bogus/);

  const validScore = runCli('score.mjs', ['--json'], JSON.stringify(baseScores()));
  assert.equal(validScore.status, 0);
  assert.equal(JSON.parse(validScore.stdout).total, 84);

  const unknownCalibration = runCli('calibration.mjs', ['--jsno']);
  assert.equal(unknownCalibration.status, 1);
  assert.equal(unknownCalibration.stdout, '');
  assert.match(unknownCalibration.stderr, /unknown option: --jsno/);

  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'novelcritic-cli-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const repeatFiles = ['a', 'b', 'c'].map((label) => {
    const resultFile = path.join(directory, `${label}.json`);
    fs.writeFileSync(resultFile, JSON.stringify({ label, scores: baseScores() }));
    return resultFile;
  });
  const validCalibration = runCli('calibration.mjs', ['repeat', '--json', ...repeatFiles]);
  assert.equal(validCalibration.status, 0);
  assert.equal(JSON.parse(validCalibration.stdout).passed, true);

  const file = path.join(directory, 'evaluation_history.json');
  const initialized = runCli('history.mjs', ['init', '--file', file, '--book', 'CLI test']);
  assert.equal(initialized.status, 0);

  const unknownHistory = runCli('history.mjs', ['init', '--file', file, '--bogus']);
  assert.equal(unknownHistory.status, 1);
  assert.match(unknownHistory.stderr, /unknown option: --bogus/);

  const wrongCommandOption = runCli('history.mjs', ['list', '--file', file, '--force']);
  assert.equal(wrongCommandOption.status, 1);
  assert.match(wrongCommandOption.stderr, /option --force is not valid for "list"/);

  const strayArgument = runCli('history.mjs', ['list', '--file', file, 'extra']);
  assert.equal(strayArgument.status, 1);
  assert.match(strayArgument.stderr, /unexpected positional argument: extra/);

  const unknownCommand = runCli('history.mjs', ['frobnicate']);
  assert.equal(unknownCommand.status, 1);
  assert.match(unknownCommand.stderr, /unknown command "frobnicate"/);
  assert.equal(loadHistory(file).records.length, 0);
});

test('quote verification accepts exact curly, corner and ASCII quotations with whitespace folding', () => {
  const source = [
    '她停在门前，说：“雨还没停。”',
    '「灯火」仍在窗边。',
    'He said, "Keep the lamp bright."',
    'The gate opened',
    'at dawn.',
  ].join('\n');
  const report = [
    '她停在门前，说： “雨还没停。”',
    '「灯火」仍在窗边。',
    'He said, "Keep the lamp bright."',
    '“The gate opened at dawn.”',
  ].join('\n');
  const result = verifyQuotes(report, source);
  assert.equal(result.ok, true, JSON.stringify(result.unmatched));
  assert.equal(result.totals.quotes, 4);
  assert.equal(result.totals.matched, 4);
  assert.equal(result.totals.unmatched, 0);
  assert.equal(result.totals.issues, 0);
  assert.equal(result.semanticVerification, 'not-performed');
  assert.deepEqual(result.quotes.map((quote) => quote.quote), ['curly', 'corner', 'ascii', 'curly']);
  assert.equal(normalizeForQuoteMatch('  a\n\t b  '), 'a b');
});

test('quote verification rejects changed wording, numbers, punctuation and non-contiguous ellipsis', () => {
  const source = '价格是三两银子，不是五两。Keep the lamp bright.';
  const cases = [
    '“价格是三两银子，不是六两。”',
    '“价格是三两银子,不是五两。”',
    '“价格是三两……不是五两。”',
    '“keep the lamp bright.”',
    '“价格是三两银子。”补充说明“一句并不存在的话。”',
  ];
  for (const report of cases) {
    const result = verifyQuotes(report, source);
    assert.equal(result.ok, false, report);
    assert.ok(result.totals.unmatched >= 1 || result.totals.issues >= 1, report);
  }
  const noQuotes = verifyQuotes('No quoted material in this reader record.', source);
  assert.equal(noQuotes.ok, true);
  assert.equal(noQuotes.totals.quotes, 0);
});

test('quote verification can match any supplied source and reports source indices', () => {
  const canon = '蓝焰只在钟响后出现。Gate policy: closed at midnight.';
  const chapter = '他把灯放在窗边，低声说：“别回头。”';
  const report = [
    '规则原文：“蓝焰只在钟响后出现。”',
    '章节引文：“别回头。”',
    '英文规则：“Gate policy: closed at midnight.”',
  ].join('\n');
  const result = verifyQuotes(report, [canon, chapter]);
  assert.equal(result.ok, true);
  assert.deepEqual(result.quotes.map((quote) => quote.matchedSources), [[0], [1], [0]]);
  assert.equal(result.totals.sources, 2);
});

test('quote extraction keeps outermost nested spans, separates adjacent quotes, and decodes ASCII escapes', () => {
  const source = [
    '外“内”外',
    '甲',
    'She said, "Leave." Then she left.',
  ].join('\n');
  const report = [
    '嵌套：“外“内”外”',
    '相邻：“甲”“甲”',
    '"She said, \\"Leave.\\" Then she left."',
  ].join('\n');
  const extracted = extractQuotedSpans(report);
  assert.deepEqual(extracted.issues, []);
  assert.deepEqual(extracted.spans.map((span) => span.text), [
    '外“内”外',
    '甲',
    '甲',
    'She said, \\"Leave.\\" Then she left.',
  ]);
  const result = verifyQuotes(report, source);
  assert.equal(result.ok, true, JSON.stringify(result.unmatched));
  assert.equal(result.totals.quotes, 4);
  assert.equal(result.totals.matched, 4);
  assert.equal(result.quotes[3].normalized, 'She said, "Leave." Then she left.');
});

test('quote extraction ignores micromark-recognized Markdown code across container and inline boundaries', () => {
  const source = '真实存在的原文。\n这是后续的真正引文。';
  const report = [
    '真实引文：“真实存在的原文。”',
    '行内代码 `const absent = "fabricated";` 不参与。',
    '```js',
    'const alsoAbsent = "not in source";',
    '```',
    '- list item',
    '',
    '    ```text',
    '    "not in source either"',
    '    ```',
    '',
    '> ```text',
    '> "blockquoted code, not source"',
    '> ```',
    '',
    '`multi-line',
    '"inline code, not source"',
    'code`',
    '',
    '```same-line-code```',
    '“这是后续的真正引文。”',
    "It's a reviewer comment, not a source quotation.",
    '单引号‘也不在本工具的核对范围’不参与。',
  ].join('\n');
  const extracted = extractQuotedSpans(report);
  assert.deepEqual(extracted.issues, []);
  assert.deepEqual(extracted.spans.map((span) => span.text), ['真实存在的原文。', '这是后续的真正引文。']);
  const result = verifyQuotes(report, source);
  assert.equal(result.ok, true);
  assert.equal(result.totals.quotes, 2);
  assert.equal(result.quotes[0].text, '真实存在的原文。');
});

test('quote verification preserves code backslashes while decoding escapes only in report prose', () => {
  const inlineLiteral = '代码 `a\\*b` 完';
  const inlineWithoutBackslash = '代码 `a*b` 完';
  const inlineReport = '“代码 `a\\*b` 完”';
  const inlinePass = verifyQuotes(inlineReport, inlineLiteral);
  assert.equal(inlinePass.ok, true, JSON.stringify(inlinePass));
  assert.equal(inlinePass.quotes[0].normalized, inlineLiteral);
  const inlineFail = verifyQuotes(inlineReport, inlineWithoutBackslash);
  assert.equal(inlineFail.ok, false);
  assert.equal(inlineFail.quotes[0].matched, false);
  assert.equal(inlineFail.issues.length, 0);

  const fencedLiteral = '前文\n```text\na\\*b "not a delimiter"\n```\n后文';
  const fencedReport = `“${fencedLiteral}”`;
  const fencedPass = verifyQuotes(fencedReport, fencedLiteral);
  assert.equal(fencedPass.ok, true, JSON.stringify(fencedPass));
  assert.equal(fencedPass.totals.quotes, 1);
  assert.equal(fencedPass.quotes[0].normalized, fencedLiteral.replace(/\s+/gu, ' '));
  const fencedFail = verifyQuotes(fencedReport, fencedLiteral.replace('a\\*b', 'a*b'));
  assert.equal(fencedFail.ok, false);
  assert.equal(fencedFail.quotes[0].matched, false);

  const proseEscape = verifyQuotes('“正文 a\\*b 完”', '正文 a*b 完');
  assert.equal(proseEscape.ok, true);
  assert.equal(proseEscape.quotes[0].normalized, '正文 a*b 完');
  const sourceNotDecoded = verifyQuotes('“正文 a\\\\*b 完”', '正文 a\\*b 完');
  assert.equal(sourceNotDecoded.ok, true);
  assert.equal(sourceNotDecoded.quotes[0].normalized, '正文 a\\*b 完');

  const nested = verifyQuotes('“她问「代码 `a\\*b`」”', '她问「代码 `a\\*b`」');
  assert.equal(nested.ok, true);
  assert.equal(nested.totals.quotes, 1);
  assert.equal(nested.quotes[0].normalized, '她问「代码 `a\\*b`」');
});

test('ambiguous ASCII quotation sequences fail closed while adjacent, escaped and mixed quotes work', () => {
  for (const report of [
    '"She said, "Leave." Then she left."',
    '"He said, "" Then he left."',
    '"He said, " " Then he left."',
  ]) {
    const ambiguous = verifyQuotes(report, 'He said, Then he left.');
    assert.equal(ambiguous.ok, false, report);
    assert.equal(ambiguous.totals.quotes, 0, report);
    assert.equal(ambiguous.totals.matched, 0, report);
    assert.equal(ambiguous.totals.unmatched, 0, report);
    assert.equal(ambiguous.totals.issues, 1, report);
    assert.equal(ambiguous.issues[0].kind, 'ambiguous_ascii_quote_sequence', report);
  }
  const separated = verifyQuotes('"甲"和"乙"', '甲乙');
  assert.equal(separated.ok, false);
  assert.equal(separated.issues[0].kind, 'ambiguous_ascii_quote_sequence');
  const punctuationSeparated = verifyQuotes('"甲"、"乙"', '甲乙');
  assert.equal(punctuationSeparated.ok, false);
  assert.equal(punctuationSeparated.issues[0].kind, 'ambiguous_ascii_quote_sequence');
  const codeSeparated = verifyQuotes('"甲" `code` "乙"', '甲乙code');
  assert.equal(codeSeparated.ok, false);
  assert.equal(codeSeparated.issues[0].kind, 'ambiguous_ascii_quote_sequence');

  for (const report of ['"甲""乙"', '"甲" "乙"']) {
    const adjacent = verifyQuotes(report, '甲乙');
    assert.equal(adjacent.ok, true, report);
    assert.deepEqual(adjacent.quotes.map((quote) => quote.text), ['甲', '乙']);
  }
  const escaped = verifyQuotes(
    '"She said, \\"Leave.\\" Then she left."',
    'She said, "Leave." Then she left.',
  );
  assert.equal(escaped.ok, true);
  assert.equal(escaped.totals.quotes, 1);
  assert.equal(escaped.quotes[0].normalized, 'She said, "Leave." Then she left.');

  for (const [report, source, text] of [
    ['“She said, "Leave." Now.”', 'She said, "Leave." Now.', 'She said, "Leave." Now.'],
    ['"外“内”外"', '外“内”外', '外“内”外'],
    ['“参见「灯火」。”', '参见「灯火」。', '参见「灯火」。'],
    ['「参见“灯火”。」', '参见“灯火”。', '参见“灯火”。'],
  ]) {
    const mixed = verifyQuotes(report, source);
    assert.equal(mixed.ok, true, report);
    assert.equal(mixed.totals.quotes, 1);
    assert.equal(mixed.quotes[0].text, text);
  }

  for (const report of [
    '第一段 "甲" 说明。\n\n第二段 "乙" 说明。',
    '# 标题 "甲"\n\n正文 "乙"',
    '"甲"\n\n"乙"',
  ]) {
    const paragraphs = verifyQuotes(report, '甲乙');
    assert.equal(paragraphs.ok, true, report);
    assert.deepEqual(paragraphs.quotes.map((quote) => quote.text), ['甲', '乙']);
  }
});

test('ASCII candidates crossing any Markdown block boundary fail closed instead of matching fragments', () => {
  for (const separator of ['\n\n', '\n\n\n', '\n\n\n\n']) {
    const report = `"He said,${separator}"Fabricated claim." Then he left."`;
    const result = verifyQuotes(report, 'He said, Then he left.');
    assert.equal(result.ok, false, JSON.stringify(separator));
    assert.equal(result.totals.issues, 1, JSON.stringify(separator));
    assert.equal(result.issues[0].kind, 'ambiguous_ascii_quote_sequence');
    assert.equal(result.issues[0].quote, 'ascii');
    assert.equal(result.issues[0].line, 1);
    assert.equal(result.issues[0].column, 1);
  }

  const withLaterLegal = verifyQuotes(
    '"He said,\n\n"Fabricated claim." Then he left."\n\n"Later legal quote."',
    'He said, Then he left. Later legal quote.',
  );
  assert.equal(withLaterLegal.ok, false);
  assert.equal(withLaterLegal.issues[0].kind, 'ambiguous_ascii_quote_sequence');
  const later = withLaterLegal.quotes.find((quote) => quote.text === 'Later legal quote.');
  assert.ok(later);
  assert.equal(later.matched, true);

  for (const [report, source] of [
    ['# "Heading start\n\nParagraph end"', 'Heading start Paragraph end'],
    ['- "First item\n- Second item"', 'First item - Second item'],
    ['> "First paragraph\n>\n> Second paragraph"', 'First paragraph > > Second paragraph'],
    ['> "First paragraph\n\n> Second paragraph"', 'First paragraph > Second paragraph'],
    ['Intro\n\n- "First item\n\n  continuation"\n\nAfter', 'First item continuation'],
  ]) {
    const crossed = verifyQuotes(report, source);
    assert.equal(crossed.ok, false, report);
    assert.equal(crossed.totals.issues, 1, report);
    assert.equal(crossed.issues[0].kind, 'ambiguous_ascii_quote_sequence', report);
    assert.equal(crossed.issues[0].quote, 'ascii', report);
  }

  for (const newline of ['\n', '\r\n', '\r']) {
    const soft = verifyQuotes(`"He said,${newline}Then he left."`, 'He said, Then he left.');
    assert.equal(soft.ok, true, JSON.stringify(newline));
    assert.equal(soft.totals.quotes, 1, JSON.stringify(newline));
    assert.equal(soft.quotes[0].matched, true, JSON.stringify(newline));
    assert.equal(soft.issues.length, 0, JSON.stringify(newline));
  }
});

test('quote extraction treats raw HTML and autolink syntax as opaque without hiding surrounding quotations', () => {
  for (const report of [
    '<span title="fake attr">',
    '前<!-- "fake comment" -->后',
    '前<https://example.com/a"fake"b>后',
    '前<![CDATA[ "cdata fake" ]]>后',
    '前<?pi "pi fake"?>后',
  ]) {
    const extracted = extractQuotedSpans(report);
    assert.deepEqual(extracted.spans, [], report);
    assert.deepEqual(extracted.issues, [], report);
  }

  const wrappedHtml = '“前<span title="attr">文</span>后”';
  const outer = verifyQuotes(wrappedHtml, '前<span title="attr">文</span>后');
  assert.equal(outer.ok, true, JSON.stringify(outer));
  assert.deepEqual(outer.quotes.map((quote) => quote.text), ['前<span title="attr">文</span>后']);

  const adjacentCurly = verifyQuotes('正文<span title="x">前</span>“真实”后', '真实');
  assert.equal(adjacentCurly.ok, true);
  assert.deepEqual(adjacentCurly.quotes.map((quote) => quote.text), ['真实']);
  const adjacentAscii = verifyQuotes('正文<span title="x">前</span>"real"后', 'real');
  assert.equal(adjacentAscii.ok, true);
  assert.deepEqual(adjacentAscii.quotes.map((quote) => quote.text), ['real']);
  const ordinaryAscii = verifyQuotes('普通正文 "ordinary quote" 保留。', 'ordinary quote');
  assert.equal(ordinaryAscii.ok, true);
  assert.deepEqual(ordinaryAscii.quotes.map((quote) => quote.text), ['ordinary quote']);

  const blockText = verifyQuotes(
    '<div title="block fake">\n"block text"\n</div>',
    'block text',
  );
  assert.equal(blockText.ok, true, JSON.stringify(blockText));
  assert.equal(blockText.status, 'verified');
  assert.deepEqual(blockText.quotes.map((quote) => quote.text), ['block text']);
});

test('parsed HTML flow keeps real report quotations while excluding tags, attributes, comments and declarations', () => {
  const fabricated = verifyQuotes(
    '<div>\n“伪造引文”\n</div>',
    '完全无关的原文',
  );
  assert.equal(fabricated.ok, false);
  assert.equal(fabricated.status, 'failed');
  assert.equal(fabricated.totals.quotes, 1);
  assert.equal(fabricated.totals.matched, 0);
  assert.equal(fabricated.totals.unmatched, 1);
  assert.equal(fabricated.totals.issues, 0);
  assert.equal(fabricated.coverage.complete, true);
  assert.deepEqual(fabricated.quotes.map((quote) => quote.text), ['伪造引文']);
  assert.equal(fabricated.quotes[0].matched, false);

  const attributeText = verifyQuotes(
    '<div title="fake attr" data-x=\'single\'>正文 “真”</div>',
    '真',
  );
  assert.equal(attributeText.status, 'verified');
  assert.deepEqual(attributeText.quotes.map((quote) => quote.text), ['真']);

  for (const [report, expected] of [
    ['<!-- "comment fake" --> "tail quote"', 'tail quote'],
    ['<!DOCTYPE html PUBLIC "declaration fake"> "tail quote"', 'tail quote'],
    ['<?pi "processing fake"?> "tail quote"', 'tail quote'],
    ['<![CDATA[ "cdata fake" ]]> "tail quote"', 'tail quote'],
  ]) {
    const trailing = verifyQuotes(report, expected);
    assert.equal(trailing.ok, true, report);
    assert.equal(trailing.status, 'verified', report);
    assert.equal(trailing.coverage.complete, true, report);
    assert.deepEqual(trailing.quotes.map((quote) => quote.text), [expected], report);
  }

  for (const kind of ['curly', 'corner', 'ascii']) {
    const inner = {
      curly: '“HTML 正文引文”',
      corner: '「HTML 正文引文」',
      ascii: '"HTML ASCII quote"',
    }[kind];
    const expected = kind === 'ascii' ? 'HTML ASCII quote' : 'HTML 正文引文';
    const result = verifyQuotes(
      `<div title="attr fake">\n${inner}\n</div>`,
      expected,
    );
    assert.equal(result.ok, true, kind);
    assert.equal(result.status, 'verified', kind);
    assert.deepEqual(result.quotes.map((quote) => quote.text), [expected], kind);
  }

  const around = verifyQuotes(
    '“前置”\n\n<div title="fake">\n“HTML 内”\n</div>\n\n“后置”',
    '前置 HTML 内 后置',
  );
  assert.equal(around.ok, true, JSON.stringify(around));
  assert.equal(around.status, 'verified');
  assert.deepEqual(around.quotes.map((quote) => quote.text), ['前置', 'HTML 内', '后置']);

  const simultaneous = verifyQuotes(
    '<div title="fake attr">“属性旁真引文” "ASCII adjacent"</div>',
    '属性旁真引文\nASCII adjacent',
  );
  assert.equal(simultaneous.ok, true, JSON.stringify(simultaneous));
  assert.equal(simultaneous.status, 'verified');
  assert.deepEqual(simultaneous.quotes.map((quote) => quote.text), ['属性旁真引文', 'ASCII adjacent']);
});

test('outer Chinese quotations spanning an HTML flow keep their closing delimiters', () => {
  const source = '<div>\n原文\n</div>';
  for (const [open, close] of [['“', '”'], ['「', '」']]) {
    const result = verifyQuotes(`${open}${source}${close}`, source);
    assert.equal(result.ok, true, JSON.stringify(result));
    assert.equal(result.status, 'verified');
    assert.equal(result.coverage.complete, true);
    assert.equal(result.totals.quotes, 1);
    assert.equal(result.totals.matched, 1);
    assert.equal(result.totals.unmatched, 0);
    assert.equal(result.totals.issues, 0);
    assert.equal(result.quotes[0].text, source);
    assert.equal(result.issues.length, 0);
  }
});

test('HTML raw-text and malformed flows are incomplete while ordinary zero-quote reports are distinguished', () => {
  for (const report of [
    '<script>\nconst x = "fake";\nconst y = “伪造”;\n</script>',
    '<style>\n.x::after { content: "fake" }\n</style>',
  ]) {
    const rawText = verifyQuotes(report, 'fake 伪造');
    assert.equal(rawText.ok, true, report);
    assert.equal(rawText.status, 'incomplete', report);
    assert.equal(rawText.coverage.complete, false, report);
    assert.equal(rawText.coverage.unsupportedHtmlRegions, 1, report);
    assert.deepEqual(rawText.incompleteReasons, ['unsupported_html_content'], report);
    assert.equal(rawText.totals.quotes, 0, report);
  }

  const scriptAndReal = verifyQuotes(
    '<script>const x = "fake";</script>\n\n“真实引文”',
    '真实引文',
  );
  assert.equal(scriptAndReal.ok, true);
  assert.equal(scriptAndReal.status, 'incomplete');
  assert.equal(scriptAndReal.totals.quotes, 1);
  assert.equal(scriptAndReal.totals.matched, 1);
  assert.equal(scriptAndReal.coverage.unsupportedHtmlRegions, 1);

  const malformed = verifyQuotes('<div title="unterminated>text"', 'text');
  assert.equal(malformed.status, 'incomplete');
  assert.equal(malformed.ok, true);
  assert.equal(malformed.coverage.unsupportedHtmlRegions, 1);
  assert.equal(malformed.totals.quotes, 0);
});

test('inline raw-text elements are opaque across layouts and never produce verified', () => {
  const closedRawText = ['script', 'style', 'xmp', 'iframe', 'noembed', 'noframes', 'noscript'];
  for (const tag of closedRawText) {
    for (const separator of ['', '\n']) {
      const report = `前“真一”<${tag}>${separator}const x = "fake";${separator}</${tag}>后“真二”`;
      const result = verifyQuotes(report, '真一 真二');
      assert.equal(result.ok, true, `${tag}:${JSON.stringify(separator)}`);
      assert.equal(result.status, 'incomplete', `${tag}:${JSON.stringify(separator)}`);
      assert.equal(result.coverage.complete, false);
      assert.ok(result.coverage.unsupportedHtmlRegions >= 1);
      assert.deepEqual(result.incompleteReasons, ['unsupported_html_content']);
      assert.equal(result.totals.quotes, 2);
      assert.equal(result.totals.matched, 2);
      assert.equal(result.totals.unmatched, 0);
      assert.equal(result.totals.issues, 0);
      assert.deepEqual(result.quotes.map((quote) => quote.text), ['真一', '真二']);
    }
  }
  const plaintext = verifyQuotes(
    '前“真一”<plaintext>\nconst x = "fake";\n后“真二”',
    '真一 真二',
  );
  assert.equal(plaintext.ok, true);
  assert.equal(plaintext.status, 'incomplete');
  assert.equal(plaintext.coverage.unsupportedHtmlRegions, 1);
  assert.deepEqual(plaintext.quotes.map((quote) => quote.text), ['真一']);
  assert.equal(plaintext.unmatched.length, 0);
});

test('inline raw-text detection survives PI, CDATA, and incorrectly closed comment prefixes', () => {
  const tags = ['script', 'style', 'xmp', 'iframe', 'noembed', 'noframes', 'noscript', 'plaintext'];
  const prefixes = [
    ['<?pi >', '?>'],
    ['<![CDATA[ >', ']]>'],
    ['<!-- --!> ', 'x=1--!>'],
  ];
  for (const tag of tags) {
    for (const [prefix, rawPrefix] of prefixes) {
      const closed = tag !== 'plaintext';
      const report = `前“真一”${prefix}<${tag}>${rawPrefix}"fake"${closed ? `</${tag}>` : ''}后“真二”`;
      const expected = closed ? ['真一', '真二'] : ['真一'];
      const result = verifyQuotes(report, '真一 真二 fake');
      assert.equal(result.ok, true, `${tag}:${prefix}`);
      assert.equal(result.status, 'incomplete', `${tag}:${prefix}`);
      assert.ok(result.coverage.unsupportedHtmlRegions >= 1, `${tag}:${prefix}`);
      assert.deepEqual(result.quotes.map((quote) => quote.text), expected, `${tag}:${prefix}`);
      assert.ok(result.quotes.every((quote) => quote.matched), `${tag}:${prefix}`);
      assert.ok(!result.quotes.some((quote) => quote.text === 'fake'), `${tag}:${prefix}`);
    }
  }
});

test('HTML-tokenizer-accepted malformed inline tags cannot leak raw-text or attribute quotations', () => {
  const tags = ['script', 'style', 'xmp', 'iframe', 'noembed', 'noframes', 'noscript', 'plaintext'];
  const formsFor = (tag) => [
    `<${tag}/x>`,
    `<${tag}/ x>`,
    `<${tag}/ >`,
    `<${tag} x=>`,
    `<${tag} =x>`,
    `<${tag} <x>`,
    `<${tag} @click=x>`,
  ];
  for (const tag of tags) {
    for (const form of formsFor(tag)) {
      const closed = tag !== 'plaintext';
      const report = `前“真一”${form}"fake"${closed ? `</${tag}>` : ''}后“真二”`;
      const expected = closed ? ['真一', '真二'] : ['真一'];
      const result = verifyQuotes(report, '真一 真二 fake');
      assert.equal(result.ok, true, form);
      assert.equal(result.status, 'incomplete', form);
      assert.ok(result.coverage.unsupportedHtmlRegions >= 1, form);
      assert.deepEqual(result.quotes.map((quote) => quote.text), expected, form);
      assert.ok(result.quotes.every((quote) => quote.matched), form);
      assert.ok(!result.quotes.some((quote) => /fake/.test(quote.text)), form);
    }
  }

  const malformedSpan = verifyQuotes(
    '前“真”<span @click=x title="fake">“真二”</span>后',
    '真 fake 真二',
  );
  assert.equal(malformedSpan.ok, true, JSON.stringify(malformedSpan));
  assert.equal(malformedSpan.status, 'verified');
  assert.equal(malformedSpan.coverage.complete, true);
  assert.deepEqual(malformedSpan.quotes.map((quote) => quote.text), ['真', '真二']);
  assert.ok(malformedSpan.quotes.every((quote) => quote.matched));
  assert.ok(!malformedSpan.quotes.some((quote) => quote.text === 'fake'));
});

test('unclosed inline raw-text masks from its start tag through EOF without hiding earlier quotations', () => {
  for (const tag of ['script', 'style', 'xmp', 'iframe', 'noembed', 'noframes', 'noscript', 'plaintext']) {
    const report = `前“真一”<${tag}>"fake" 和 “伪造二”`;
    const result = verifyQuotes(report, '真一 fake 伪造二');
    assert.equal(result.ok, true, tag);
    assert.equal(result.status, 'incomplete', tag);
    assert.ok(result.coverage.unsupportedHtmlRegions >= 1, tag);
    assert.deepEqual(result.quotes.map((quote) => quote.text), ['真一'], tag);
    assert.equal(result.quotes[0].matched, true, tag);
    assert.equal(result.totals.quotes, 1, tag);
  }
  const adjacent = verifyQuotes(
    '前“真一”<script>"fake1"</script><style>"fake2"</style>后“真二”',
    '真一 真二 fake1 fake2',
  );
  assert.equal(adjacent.ok, true);
  assert.equal(adjacent.status, 'incomplete');
  assert.ok(adjacent.coverage.unsupportedHtmlRegions >= 1);
  assert.deepEqual(adjacent.quotes.map((quote) => quote.text), ['真一', '真二']);

  const ordinaryMath = verifyQuotes(
    '普通数学 a < b，c > d，x<y 和 1<2。 “真实”',
    '真实',
  );
  assert.equal(ordinaryMath.ok, true);
  assert.equal(ordinaryMath.status, 'verified');
  assert.equal(ordinaryMath.coverage.unsupportedHtmlRegions, 0);
  assert.deepEqual(ordinaryMath.quotes.map((quote) => quote.text), ['真实']);

  const escapedTag = verifyQuotes('\\<script>"literal"</script> 与 “真实”', 'literal 真实');
  assert.equal(escapedTag.ok, true);
  assert.equal(escapedTag.status, 'verified');
  assert.equal(escapedTag.coverage.unsupportedHtmlRegions, 0);
  assert.deepEqual(escapedTag.quotes.map((quote) => quote.text), ['literal', '真实']);

  for (const report of [
    '`<script>"fake"</script>` “真实”',
    '```html\n<script>"fake"</script>\n```\n\n“真实”',
  ]) {
    const codeIsolated = verifyQuotes(report, '真实 fake');
    assert.equal(codeIsolated.ok, true, report);
    assert.equal(codeIsolated.status, 'incomplete', report);
    assert.equal(codeIsolated.coverage.codeRegions, 1, report);
    assert.equal(codeIsolated.coverage.unsupportedHtmlRegions, 0, report);
    assert.deepEqual(codeIsolated.quotes.map((quote) => quote.text), ['真实'], report);
  }
});

test('F1: tokenizer ranges and tree-builder audit prevent ignored-tag attribute quotation leaks', () => {
  for (const [report, source] of [
    ['前言</div title="fake">正文', 'fake 正文'],
    ['前言<div><body @click=x title="fake">正文</div>', 'fake 正文'],
  ]) {
    const result = verifyQuotes(report, source);
    assert.equal(result.ok, true, report);
    assert.equal(result.status, 'incomplete', report);
    assert.equal(result.coverage.complete, false, report);
    assert.ok(result.coverage.unsupportedHtmlRegions >= 1, report);
    assert.equal(result.totals.quotes, 0, report);
    assert.equal(result.totals.matched, 0, report);
    assert.ok(!result.quotes.some((quote) => quote.text === 'fake'), report);
  }
  const preserved = verifyQuotes(
    '前“真一”</div title="fake">中“真二”<div><body @click=x title="fake2">后“真三”',
    '真一 真二 真三 fake fake2',
  );
  assert.equal(preserved.status, 'incomplete');
  assert.equal(preserved.ok, true);
  assert.equal(preserved.coverage.unsupportedHtmlRegions, 2);
  assert.deepEqual(preserved.quotes.map((quote) => quote.text), ['真一', '真二', '真三']);
  assert.ok(preserved.quotes.every((quote) => quote.matched));
});

test('F2/F3: inline HTML tokenization cannot cross Markdown blocks or consume link resources', () => {
  const f2 = verifyQuotes(
    '普通正文 <div open\n\n“被吞掉的引文”后续 > 结束\n\n“可见引文”',
    '可见引文',
  );
  assert.equal(f2.ok, false);
  assert.equal(f2.status, 'failed');
  assert.equal(f2.coverage.complete, true);
  assert.equal(f2.coverage.unsupportedHtmlRegions, 0);
  assert.deepEqual(f2.quotes.map((quote) => quote.text), ['被吞掉的引文', '可见引文']);
  assert.deepEqual(f2.quotes.map((quote) => quote.matched), [false, true]);
  assert.equal(f2.totals.matched, 1);
  assert.equal(f2.totals.unmatched, 1);

  const f2Both = verifyQuotes(
    '普通正文 <div open\n\n“被吞掉的引文”后续 > 结束\n\n“可见引文”',
    '被吞掉的引文 可见引文',
  );
  assert.equal(f2Both.ok, true);
  assert.equal(f2Both.status, 'verified');
  assert.equal(f2Both.coverage.unsupportedHtmlRegions, 0);
  assert.deepEqual(f2Both.quotes.map((quote) => quote.text), ['被吞掉的引文', '可见引文']);
  assert.ok(f2Both.quotes.every((quote) => quote.matched));

  for (const report of [
    '参见 [记录](<script>) 后续 “真实引文”',
    "[记录](https://example.test '<script>') 后续 “真实引文”",
    '[记录](https://example.test "<script>") 后续 “真实引文”',
    '[记录](https://example.test \'title "fake" here\') 后续 “真实引文”',
  ]) {
    const f3 = verifyQuotes(report, '真实引文 fake');
    assert.equal(f3.ok, true, report);
    assert.equal(f3.status, 'verified', report);
    assert.equal(f3.coverage.complete, true, report);
    assert.equal(f3.coverage.unsupportedHtmlRegions, 0, report);
    assert.deepEqual(f3.quotes.map((quote) => quote.text), ['真实引文'], report);
  }
  const labelQuote = verifyQuotes(
    '[“标签引文”](<script>) 后续 “真实引文”',
    '标签引文 真实引文',
  );
  assert.equal(labelQuote.ok, true);
  assert.equal(labelQuote.status, 'verified');
  assert.deepEqual(labelQuote.quotes.map((quote) => quote.text), ['标签引文', '真实引文']);
});

test('N1: blockquote-contained HTML flows are conservatively unsupported instead of leaking container markers', () => {
  for (const [report, source] of [
    ['> <div\n> title="fake">“真实”', 'fake 真实'],
    ['> > <div\n> > title="fake">“真实”', 'fake 真实'],
    ['><div\n>title="fake">“真实”', 'fake 真实'],
  ]) {
    const result = verifyQuotes(report, source);
    assert.equal(result.ok, true, report);
    assert.equal(result.status, 'incomplete', report);
    assert.equal(result.coverage.complete, false, report);
    assert.equal(result.coverage.unsupportedHtmlRegions, 1, report);
    assert.deepEqual(result.incompleteReasons, ['unsupported_html_content'], report);
    assert.equal(result.totals.quotes, 0, report);
    assert.ok(!result.quotes.some((quote) => /fake|真实/.test(quote.text)), report);
  }
  const mixed = verifyQuotes(
    '> <div title="fake">\n> “正文引文”\n\n“外层可见引文”',
    'fake 正文引文 外层可见引文',
  );
  assert.equal(mixed.status, 'incomplete');
  assert.equal(mixed.ok, true);
  assert.equal(mixed.coverage.unsupportedHtmlRegions, 1);
  assert.deepEqual(mixed.quotes.map((quote) => quote.text), ['外层可见引文']);
  assert.equal(mixed.quotes[0].matched, true);

  const plainBlockquote = verifyQuotes('> 普通正文 “引用块可见引文”', '引用块可见引文');
  assert.equal(plainBlockquote.ok, true);
  assert.equal(plainBlockquote.status, 'verified');
  assert.equal(plainBlockquote.coverage.unsupportedHtmlRegions, 0);
  assert.deepEqual(plainBlockquote.quotes.map((quote) => quote.text), ['引用块可见引文']);
});

test('N2: complete definitions and reference-label syntax are hidden while visible labels remain checked', () => {
  const hiddenReal = [
    ['[ref]: /url \'标题 “fake”\'\n\n“真实”', 'fake 真实'],
    ['[“fake”]: /url\n\n“真实”', 'fake 真实'],
    ['[ref]: /url "fake title"\n\n“真实”', 'fake title 真实'],
    ['[可见][“fake”] 后续 “真实”\n\n[“fake”]: /url', '可见 真实 fake'],
    ['![可见][“fake”] 后续 “真实”\n\n[“fake”]: /url', '可见 真实 fake'],
    ['[可见][<script>] 后续 “真实”\n\n[<script>]: /url', '可见 真实'],
    ['[可见][<style>] 后续 “真实”\n\n[<style>]: /url', '可见 真实'],
    ['[可见][] 后续 “真实”\n\n[可见]: /url "title “fake”"', '可见 真实 fake'],
    ['[可见] 后续 “真实”\n\n[可见]: /url "title “fake”"', '可见 真实 fake'],
  ];
  for (const [report, source] of hiddenReal) {
    const result = verifyQuotes(report, source);
    assert.equal(result.ok, true, report);
    assert.equal(result.status, 'verified', report);
    assert.equal(result.coverage.complete, true, report);
    assert.equal(result.coverage.unsupportedHtmlRegions, 0, report);
    assert.deepEqual(result.quotes.map((quote) => quote.text), ['真实'], report);
    assert.deepEqual(result.issues, [], report);
  }

  for (const [report, expected] of [
    ['[“可见标签”][ref] 后续 “真实”\n\n[ref]: /url "title “fake”"', ['可见标签', '真实']],
    ['![“图片标签”][ref] 后续 “真实”\n\n[ref]: /url "title “fake”"', ['图片标签', '真实']],
  ]) {
    const result = verifyQuotes(report, expected.join(' ') + ' fake');
    assert.equal(result.ok, true, report);
    assert.equal(result.status, 'verified', report);
    assert.deepEqual(result.quotes.map((quote) => quote.text), expected, report);
    assert.ok(result.quotes.every((quote) => quote.matched), report);
  }

  const undefinedReference = verifyQuotes(
    '[可见][“fake”] 后续 “真实”',
    '可见 fake 真实',
  );
  assert.equal(undefinedReference.ok, true);
  assert.equal(undefinedReference.status, 'verified');
  assert.deepEqual(undefinedReference.quotes.map((quote) => quote.text), ['fake', '真实']);

  const inlineResource = verifyQuotes('[记录](<script>) 后续 “真实”', '真实');
  assert.equal(inlineResource.ok, true);
  assert.equal(inlineResource.status, 'verified');
  assert.deepEqual(inlineResource.quotes.map((quote) => quote.text), ['真实']);
});

test('parse5 text ranges must match original source; ignored or merged HTML syntax fails closed', () => {
  for (const [report, source] of [
    ['<div><body title="fake-body-quote">正文</body></div>', 'fake-body-quote'],
    ['<div>甲<body title="fake-body-quote">乙</body>丙</div>', 'fake-body-quote'],
    ['<form>甲<form title="fake-form-quote">乙</form>丙</form>', 'fake-form-quote'],
    ['<div>\n<!DOCTYPE html PUBLIC "fake-doctype-quote">\n正文\n</div>', 'fake-doctype-quote'],
  ]) {
    const result = verifyQuotes(report, source);
    assert.equal(result.ok, true, report);
    assert.equal(result.status, 'incomplete', report);
    assert.equal(result.coverage.complete, false, report);
    assert.ok(result.coverage.unsupportedHtmlRegions >= 1, report);
    assert.deepEqual(result.incompleteReasons, ['unsupported_html_content'], report);
    assert.equal(result.totals.quotes, 0, report);
    assert.equal(result.totals.matched, 0, report);
    assert.equal(result.totals.unmatched, 0, report);
    assert.equal(result.totals.issues, 0, report);
  }

  const normalNested = verifyQuotes(
    '<div title="outer"><section><span title="inner">嵌套正文 “真实”</span></section></div>',
    '真实',
  );
  assert.equal(normalNested.ok, true, JSON.stringify(normalNested));
  assert.equal(normalNested.status, 'verified');
  assert.equal(normalNested.coverage.complete, true);
  assert.deepEqual(normalNested.quotes.map((quote) => quote.text), ['真实']);

  const mixed = verifyQuotes(
    '<div><body title="fake-body-quote">正文</body></div>\n\n“真实引文”',
    'fake-body-quote 真实引文',
  );
  assert.equal(mixed.ok, true);
  assert.equal(mixed.status, 'incomplete');
  assert.ok(mixed.coverage.unsupportedHtmlRegions >= 1);
  assert.deepEqual(mixed.quotes.map((quote) => quote.text), ['真实引文']);
  assert.equal(mixed.quotes[0].matched, true);
  assert.equal(mixed.unmatched.length, 0);
});

test('verification status separates verified, no quotes, incomplete coverage and failure', () => {
  const noQuotes = verifyQuotes('普通报告没有引文。', '原文');
  assert.equal(noQuotes.ok, true);
  assert.equal(noQuotes.status, 'no_quotes_found');
  assert.equal(noQuotes.coverage.complete, true);
  assert.deepEqual(noQuotes.incompleteReasons, []);
  assert.deepEqual(noQuotes.totals, { quotes: 0, matched: 0, unmatched: 0, issues: 0, sources: 1 });

  const onlyHtml = verifyQuotes('<div>\n普通正文\n</div>', '原文');
  assert.equal(onlyHtml.status, 'no_quotes_found');
  assert.equal(onlyHtml.ok, true);
  assert.equal(onlyHtml.coverage.complete, true);
  assert.equal(onlyHtml.totals.quotes, 0);

  const closedFence = verifyQuotes('```js\nconst x = "fake";\n```\n', 'fake');
  assert.equal(closedFence.status, 'incomplete');
  assert.equal(closedFence.ok, true);
  assert.equal(closedFence.totals.quotes, 0);
  assert.equal(closedFence.totals.issues, 0);
  assert.equal(closedFence.coverage.codeRegions, 1);
  assert.equal(closedFence.coverage.unclosedCodeFence, false);
  assert.deepEqual(closedFence.incompleteReasons, ['code_regions']);

  const unclosedFence = verifyQuotes('```js\n“fake”\n', 'fake');
  assert.equal(unclosedFence.status, 'incomplete');
  assert.equal(unclosedFence.ok, true);
  assert.equal(unclosedFence.coverage.codeRegions, 1);
  assert.equal(unclosedFence.coverage.unclosedCodeFence, true);
  assert.deepEqual(unclosedFence.incompleteReasons, ['code_regions', 'unclosed_code_fence']);

  const codeAndVerified = verifyQuotes('`inline` 与 “真实”', '真实');
  assert.equal(codeAndVerified.ok, true);
  assert.equal(codeAndVerified.status, 'incomplete');
  assert.equal(codeAndVerified.totals.quotes, 1);
  assert.equal(codeAndVerified.totals.matched, 1);
  assert.equal(codeAndVerified.coverage.codeRegions, 1);

  const verified = verifyQuotes('“真实”', '真实');
  assert.equal(verified.ok, true);
  assert.equal(verified.status, 'verified');
  assert.equal(verified.coverage.complete, true);
  assert.equal(verified.semanticVerification, 'not-performed');

  const unmatched = verifyQuotes('“虚假”', '真实');
  assert.equal(unmatched.ok, false);
  assert.equal(unmatched.status, 'failed');
  assert.equal(unmatched.totals.unmatched, 1);

  const issueFailure = verifyQuotes('"He said, "" Then he left."', 'He said, Then he left.');
  assert.equal(issueFailure.ok, false);
  assert.equal(issueFailure.status, 'failed');
  assert.equal(issueFailure.totals.issues, 1);
});

test('quote verification checks raw Markdown text without rendering hard breaks or HTML entities', () => {
  const hardBreakReport = `“第一行\\\n第二行”`;
  const renderedBreak = verifyQuotes(hardBreakReport, '第一行 第二行');
  assert.equal(renderedBreak.ok, false);
  assert.equal(renderedBreak.quotes[0].normalized, '第一行\\ 第二行');
  const rawBreak = verifyQuotes(hardBreakReport, '第一行\\ 第二行');
  assert.equal(rawBreak.ok, true);

  const entityReport = '“A &quot; B”';
  const decodedEntity = verifyQuotes(entityReport, 'A " B');
  assert.equal(decodedEntity.ok, false);
  assert.equal(decodedEntity.quotes[0].normalized, 'A &quot; B');
  const rawEntity = verifyQuotes(entityReport, 'A &quot; B');
  assert.equal(rawEntity.ok, true);
});

test('quote positions treat LF, CRLF and isolated CR as single line breaks', () => {
  for (const newline of ['\n', '\r\n', '\r']) {
    const report = `序${newline}${newline}前“甲”后${newline}末`;
    const result = verifyQuotes(report, '甲');
    assert.equal(result.ok, true, JSON.stringify(newline));
    assert.equal(result.quotes[0].line, 3, JSON.stringify(newline));
    assert.equal(result.quotes[0].column, 2, JSON.stringify(newline));
    assert.equal(result.quotes[0].endLine, 3, JSON.stringify(newline));
  }
  const unmatchedCr = verifyQuotes('第一行\r“缺失”\r', '原句');
  assert.equal(unmatchedCr.ok, false);
  assert.equal(unmatchedCr.unmatched[0].line, 2);
  assert.equal(unmatchedCr.unmatched[0].column, 1);
  const issueCr = verifyQuotes('第一行\r“未闭合', '原句');
  assert.equal(issueCr.ok, false);
  assert.equal(issueCr.issues[0].line, 2);
  assert.equal(issueCr.issues[0].column, 1);
});

test('quote extraction ignores true indented code blocks including container contexts', () => {
  const report = [
    '    “普通缩进代码一”',
    '    “普通缩进代码二”',
    '',
    '>     “引用块缩进代码”',
    '',
    '- 列表项',
    '',
    '      “列表内缩进代码”',
    '',
    '“真正引文”',
    '',
    '"真正ASCII引文"',
  ].join('\n');
  const extracted = extractQuotedSpans(report);
  assert.deepEqual(extracted.issues, []);
  assert.deepEqual(extracted.spans.map((span) => span.text), ['真正引文', '真正ASCII引文']);
  const result = verifyQuotes(report, '真正引文\n真正ASCII引文');
  assert.equal(result.ok, true, JSON.stringify(result.unmatched));
  assert.equal(result.totals.quotes, 2);
});

test('quote verification rejects empty or whitespace-only sources without vacuous PASS', () => {
  for (const sources of [[], [''], ['  \n\t'], ['正常来源', '']]) {
    assert.throws(
      () => verifyQuotes('无引文。', sources),
      /source text must not be empty|at least one source text/,
    );
  }
});

test('malformed quotation delimiters fail closed instead of being silently skipped', () => {
  const unclosed = verifyQuotes('报告含“没有闭合的引文。', '没有闭合的引文。');
  assert.equal(unclosed.ok, false);
  assert.equal(unclosed.issues[0].kind, 'unclosed_quote');
  assert.equal(unclosed.totals.issues, 1);

  const unpaired = verifyQuotes('报告末尾多了一个”符号。', '报告末尾多了一个符号。');
  assert.equal(unpaired.ok, false);
  assert.equal(unpaired.issues[0].kind, 'unpaired_closing_quote');

  const asciiUnclosed = verifyQuotes('"甲，没有闭合。', '甲');
  assert.equal(asciiUnclosed.ok, false);
  assert.equal(asciiUnclosed.issues[0].kind, 'unclosed_quote');
  assert.equal(asciiUnclosed.issues[0].quote, 'ascii');

  const asciiExtra = verifyQuotes('"甲""', '甲');
  assert.equal(asciiExtra.ok, false);
  assert.equal(asciiExtra.issues[0].kind, 'unclosed_quote');
  assert.equal(asciiExtra.issues[0].quote, 'ascii');

  const mismatch = verifyQuotes('“甲」', '甲');
  assert.equal(mismatch.ok, false);
  assert.deepEqual(mismatch.issues.map((issue) => issue.kind), [
    'unclosed_quote',
    'unpaired_closing_quote',
  ]);
});

test('verify-quotes CLI reports pass/fail JSON and human output with controlled errors', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'novelcritic-quotes-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const source = path.join(directory, 'source.md');
  const report = path.join(directory, 'report.md');
  fs.writeFileSync(source, '\uFEFF灯还亮着。\r\nThe gate opened at dawn.\r\n', 'utf8');
  fs.writeFileSync(report, '原文：“灯还亮着。”\n“The gate opened at dawn.”\n', 'utf8');

  const passed = runCli('verify-quotes.mjs', ['--source', source, '--report', report, '--json']);
  assert.equal(passed.status, 0, passed.stderr);
  const parsed = JSON.parse(passed.stdout);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.totals.matched, 2);
  assert.equal(parsed.semanticVerification, 'not-performed');

  fs.writeFileSync(report, '伪造引文：“灯已经熄灭。”\n', 'utf8');
  const failed = runCli('verify-quotes.mjs', ['--source', source, '--report', report]);
  assert.equal(failed.status, 1);
  assert.match(failed.stdout, /Quote verification: FAIL/);
  assert.match(failed.stdout, /UNMATCHED line 1/);
  assert.match(failed.stdout, /Semantic support was not checked/);

  const failedJson = runCli('verify-quotes.mjs', ['--source', source, '--report', report, '--json']);
  assert.equal(failedJson.status, 1);
  assert.equal(JSON.parse(failedJson.stdout).unmatched[0].text, '灯已经熄灭。');

  const unknown = runCli('verify-quotes.mjs', ['--bogus']);
  assert.equal(unknown.status, 1);
  assert.equal(unknown.stdout, '');
  assert.match(unknown.stderr, /^novelcritic quotes: unknown option: --bogus/);

  const missingSource = runCli('verify-quotes.mjs', ['--report', report]);
  assert.equal(missingSource.status, 1);
  assert.equal(missingSource.stdout, '');
  assert.match(missingSource.stderr, /^novelcritic quotes: --source is required/);

  const emptySource = path.join(directory, 'empty.md');
  fs.writeFileSync(emptySource, ' \r\n', 'utf8');
  const empty = runCli('verify-quotes.mjs', ['--source', emptySource, '--report', report]);
  assert.equal(empty.status, 1);
  assert.equal(empty.stdout, '');
  assert.match(empty.stderr, /source text must not be empty/);

  const invalidUtf8 = path.join(directory, 'invalid.md');
  fs.writeFileSync(invalidUtf8, Buffer.from([0x22, 0xff, 0xfe, 0x22]));
  const invalid = runCli('verify-quotes.mjs', ['--source', source, '--report', invalidUtf8, '--json']);
  assert.equal(invalid.status, 1);
  assert.equal(invalid.stdout, '');
  assert.match(invalid.stderr, /not valid UTF-8/);

  const utf16 = path.join(directory, 'utf16.md');
  fs.writeFileSync(utf16, Buffer.from('\u201c灯还亮着。\u201d', 'utf16le'));
  const wrongEncoding = runCli('verify-quotes.mjs', ['--source', source, '--report', utf16]);
  assert.equal(wrongEncoding.status, 1);
  assert.equal(wrongEncoding.stdout, '');
  assert.match(wrongEncoding.stderr, /NUL bytes|not valid UTF-8/);

  fs.writeFileSync(report, '"He said, "" Then he left."\n', 'utf8');
  fs.writeFileSync(source, 'He said, Then he left.\n', 'utf8');
  const ambiguousJsonRun = runCli('verify-quotes.mjs', ['--source', source, '--report', report, '--json']);
  assert.equal(ambiguousJsonRun.status, 1);
  assert.equal(ambiguousJsonRun.stderr, '');
  const ambiguousJson = JSON.parse(ambiguousJsonRun.stdout);
  assert.equal(ambiguousJson.ok, false);
  assert.deepEqual(ambiguousJson.totals, { quotes: 0, matched: 0, unmatched: 0, issues: 1, sources: 1 });
  assert.deepEqual(ambiguousJson.quotes, []);
  assert.deepEqual(ambiguousJson.unmatched, []);
  assert.equal(ambiguousJson.issues.length, 1);
  assert.equal(ambiguousJson.issues[0].kind, 'ambiguous_ascii_quote_sequence');
  assert.equal(ambiguousJson.issues[0].line, 1);
  assert.equal(ambiguousJson.issues[0].column, 1);
  assert.equal(ambiguousJson.semanticVerification, 'not-performed');

  const ambiguousHumanRun = runCli('verify-quotes.mjs', ['--source', source, '--report', report]);
  assert.equal(ambiguousHumanRun.status, 1);
  assert.equal(ambiguousHumanRun.stderr, '');
  assert.match(ambiguousHumanRun.stdout, /^Quote verification: FAIL/);
  assert.match(ambiguousHumanRun.stdout, /Quotes: 0\/0 matched across 1 source\(s\); 1 issue\(s\)\./);
  assert.match(ambiguousHumanRun.stdout, /AMBIGUOUS_ASCII_QUOTE_SEQUENCE line 1, column 1: "He said, "" Then he left\."/);
  assert.match(ambiguousHumanRun.stdout, /Semantic support was not checked/);

  fs.writeFileSync(report, '"He said,\n\n"Fabricated claim." Then he left."\n', 'utf8');
  const crossBlockRun = runCli('verify-quotes.mjs', ['--source', source, '--report', report, '--json']);
  assert.equal(crossBlockRun.status, 1);
  assert.equal(crossBlockRun.stderr, '');
  const crossBlockJson = JSON.parse(crossBlockRun.stdout);
  assert.equal(crossBlockJson.ok, false);
  assert.equal(crossBlockJson.totals.issues, 1);
  assert.equal(crossBlockJson.totals.matched + crossBlockJson.totals.unmatched, crossBlockJson.totals.quotes);
  assert.equal(crossBlockJson.issues[0].kind, 'ambiguous_ascii_quote_sequence');
  assert.equal(crossBlockJson.issues[0].line, 1);
  assert.equal(crossBlockJson.issues[0].column, 1);
});

test('verify-quotes CLI exposes status and never labels unverified reports as PASS', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'novelcritic-status-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const source = path.join(directory, 'source.md');
  const report = path.join(directory, 'report.md');
  fs.writeFileSync(source, '真实引文\n原文\n', 'utf8');

  const checks = [
    {
      label: 'ordinary no quotes',
      text: '普通报告没有引文。\n',
      exit: 0,
      status: 'no_quotes_found',
      heading: 'Quote verification: NO QUOTES FOUND',
    },
    {
      label: 'closed code fence only',
      text: '```js\nconst x = "fake";\n```\n',
      exit: 0,
      status: 'incomplete',
      heading: 'Quote verification: INCOMPLETE',
      coverage: /Coverage: INCOMPLETE \(1 code region\(s\)\);/,
    },
    {
      label: 'unclosed code fence',
      text: '```js\n“fake”\n',
      exit: 0,
      status: 'incomplete',
      heading: 'Quote verification: INCOMPLETE',
      coverage: /1 code region\(s\), unclosed code fence/,
    },
    {
      label: 'ordinary HTML block with no quotes',
      text: '<div>\n普通正文\n</div>\n',
      exit: 0,
      status: 'no_quotes_found',
      heading: 'Quote verification: NO QUOTES FOUND',
    },
    {
      label: 'unsupported script content only',
      text: '<script>const x = "fake";</script>\n',
      exit: 0,
      status: 'incomplete',
      heading: 'Quote verification: INCOMPLETE',
      coverage: /1 unsupported HTML region\(s\)/,
    },
    {
      label: 'verified match with skipped code',
      text: '`inline` 与 “真实引文”\n',
      exit: 0,
      status: 'incomplete',
      heading: 'Quote verification: INCOMPLETE',
      coverage: /1 code region\(s\)/,
    },
    {
      label: 'verified match',
      text: '“真实引文”\n',
      exit: 0,
      status: 'verified',
      heading: 'Quote verification: PASS',
    },
    {
      label: 'unmatched',
      text: '“虚假引文”\n',
      exit: 1,
      status: 'failed',
      heading: 'Quote verification: FAIL',
    },
  ];

  for (const check of checks) {
    fs.writeFileSync(report, check.text, 'utf8');
    const jsonRun = runCli('verify-quotes.mjs', ['--source', source, '--report', report, '--json']);
    assert.equal(jsonRun.status, check.exit, check.label);
    assert.equal(jsonRun.stderr, '', check.label);
    const result = JSON.parse(jsonRun.stdout);
    assert.equal(result.status, check.status, check.label);
    assert.equal(result.coverage.complete, check.status !== 'incomplete', check.label);
    assert.equal(result.totals.matched + result.totals.unmatched, result.totals.quotes, check.label);
    assert.equal(result.semanticVerification, 'not-performed', check.label);

    const humanRun = runCli('verify-quotes.mjs', ['--source', source, '--report', report]);
    assert.equal(humanRun.status, check.exit, check.label);
    assert.equal(humanRun.stderr, '', check.label);
    assert.equal(humanRun.stdout.split(/\r?\n/, 1)[0], check.heading, check.label);
    if (check.status !== 'verified') {
      assert.doesNotMatch(humanRun.stdout, /Quote verification: PASS/, check.label);
    }
    if (check.coverage) assert.match(humanRun.stdout, check.coverage, check.label);
    if (check.status === 'no_quotes_found') {
      assert.match(humanRun.stdout, /No verifiable quotations were found/, check.label);
      assert.equal(result.totals.quotes, 0, check.label);
    }
    if (check.status === 'incomplete') {
      assert.match(humanRun.stdout, /Coverage: INCOMPLETE/, check.label);
      assert.equal(result.coverage.complete, false, check.label);
    }
  }
});

test('CLI reports B1 inline raw-text and B2 HTML recovery counterexamples as incomplete', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'novelcritic-html-blockers-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const source = path.join(directory, 'source.md');
  const report = path.join(directory, 'report.md');
  const cases = [];
  for (const tag of ['script', 'style', 'xmp', 'iframe', 'noembed', 'noframes', 'noscript']) {
    for (const separator of ['', '\n']) {
      cases.push({
        label: `inline ${tag} ${separator === '' ? 'same-line' : 'multi-line'}`,
        text: `前“真一”<${tag}>${separator}const x = "fake";${separator}</${tag}>后“真二”`,
        sourceText: '真一 真二',
        expectedQuotes: ['真一', '真二'],
      });
    }
  }
  cases.push({
    label: 'inline plaintext consumes following source',
    text: '前“真一”<plaintext>\nconst x = "fake";\n后“真二”',
    sourceText: '真一 真二',
    expectedQuotes: ['真一'],
  });
  for (const [label, text, sourceText] of [
    ['ignored nested body', '<div><body title="fake-body-quote">正文</body></div>', 'fake-body-quote'],
    ['ignored nested body merged text', '<div>甲<body title="fake-body-quote">乙</body>丙</div>', 'fake-body-quote'],
    ['ignored nested form merged text', '<form>甲<form title="fake-form-quote">乙</form>丙</form>', 'fake-form-quote'],
    ['illegal-position doctype', '<div>\n<!DOCTYPE html PUBLIC "fake-doctype-quote">\n正文\n</div>', 'fake-doctype-quote'],
  ]) {
    cases.push({ label, text, sourceText, expectedQuotes: [] });
  }
  cases.push({
    label: 'B2 unsupported region plus real quotation',
    text: '<div><body title="fake-body-quote">正文</body></div>\n\n“真实引文”',
    sourceText: 'fake-body-quote 真实引文',
    expectedQuotes: ['真实引文'],
  });

  for (const check of cases) {
    fs.writeFileSync(source, check.sourceText, 'utf8');
    fs.writeFileSync(report, check.text, 'utf8');
    const jsonRun = runCli('verify-quotes.mjs', ['--source', source, '--report', report, '--json']);
    assert.equal(jsonRun.status, 0, check.label);
    assert.equal(jsonRun.stderr, '', check.label);
    const result = JSON.parse(jsonRun.stdout);
    assert.equal(result.ok, true, check.label);
    assert.equal(result.status, 'incomplete', check.label);
    assert.equal(result.coverage.complete, false, check.label);
    assert.ok(result.coverage.unsupportedHtmlRegions >= 1, check.label);
    assert.deepEqual(result.incompleteReasons, ['unsupported_html_content'], check.label);
    assert.deepEqual(result.quotes.map((quote) => quote.text), check.expectedQuotes, check.label);
    for (const quote of result.quotes) assert.equal(quote.matched, true, check.label);
    assert.equal(result.totals.matched, check.expectedQuotes.length, check.label);
    assert.equal(result.totals.unmatched, 0, check.label);
    assert.equal(result.totals.issues, 0, check.label);
    assert.ok(!result.quotes.some((quote) => /fake/.test(quote.text)), check.label);
    assert.equal(result.semanticVerification, 'not-performed', check.label);

    const humanRun = runCli('verify-quotes.mjs', ['--source', source, '--report', report]);
    assert.equal(humanRun.status, 0, check.label);
    assert.equal(humanRun.stderr, '', check.label);
    assert.equal(humanRun.stdout.split(/\r?\n/, 1)[0], 'Quote verification: INCOMPLETE', check.label);
    assert.match(humanRun.stdout, /Coverage: INCOMPLETE/, check.label);
    assert.match(humanRun.stdout, /unsupported HTML region\(s\)/, check.label);
    assert.doesNotMatch(humanRun.stdout, /Quote verification: PASS/, check.label);
  }
});

test('CLI blocks inline raw-text tokenizer-boundary and malformed-tag leaks across all cases', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'novelcritic-inline-html-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const source = path.join(directory, 'source.md');
  const report = path.join(directory, 'report.md');
  const tags = ['script', 'style', 'xmp', 'iframe', 'noembed', 'noframes', 'noscript', 'plaintext'];
  const cases = [];
  for (const tag of tags) {
    for (const [prefix, rawPrefix] of [
      ['<?pi >', '?>'],
      ['<![CDATA[ >', ']]>'],
      ['<!-- --!> ', 'x=1--!>'],
    ]) {
      const closed = tag !== 'plaintext';
      cases.push({
        label: `${tag} after ${prefix}`,
        text: `前“真一”${prefix}<${tag}>${rawPrefix}"fake"${closed ? `</${tag}>` : ''}后“真二”`,
        expectedQuotes: closed ? ['真一', '真二'] : ['真一'],
      });
    }
    for (const form of [
      `<${tag}/x>`,
      `<${tag}/ x>`,
      `<${tag}/ >`,
      `<${tag} x=>`,
      `<${tag} =x>`,
      `<${tag} <x>`,
      `<${tag} @click=x>`,
    ]) {
      const closed = tag !== 'plaintext';
      cases.push({
        label: form,
        text: `前“真一”${form}"fake"${closed ? `</${tag}>` : ''}后“真二”`,
        expectedQuotes: closed ? ['真一', '真二'] : ['真一'],
      });
    }
    cases.push({
      label: `unclosed ${tag}`,
      text: `前“真一”<${tag}>"fake" 和 “伪造二”`,
      expectedQuotes: ['真一'],
    });
  }
  cases.push({
    label: 'malformed ordinary span attribute',
    text: '前“真”<span @click=x title="fake">“真二”</span>后',
    expectedQuotes: ['真', '真二'],
    verified: true,
  });
  cases.push({
    label: 'adjacent raw-text elements',
    text: '前“真一”<script>"fake1"</script><style>"fake2"</style>后“真二”',
    expectedQuotes: ['真一', '真二'],
  });

  for (const check of cases) {
    fs.writeFileSync(source, '真 真一 真二 fake fake1 fake2 伪造二\n', 'utf8');
    fs.writeFileSync(report, check.text, 'utf8');
    const jsonRun = runCli('verify-quotes.mjs', ['--source', source, '--report', report, '--json']);
    assert.equal(jsonRun.status, 0, check.label);
    assert.equal(jsonRun.stderr, '', check.label);
    const result = JSON.parse(jsonRun.stdout);
    assert.equal(result.ok, true, check.label);
    assert.equal(result.status, check.verified ? 'verified' : 'incomplete', check.label);
    assert.equal(result.coverage.complete, Boolean(check.verified), check.label);
    if (check.verified) assert.equal(result.coverage.unsupportedHtmlRegions, 0, check.label);
    else assert.ok(result.coverage.unsupportedHtmlRegions >= 1, check.label);
    if (!check.verified) assert.deepEqual(result.incompleteReasons, ['unsupported_html_content'], check.label);
    assert.deepEqual(result.quotes.map((quote) => quote.text), check.expectedQuotes, check.label);
    assert.ok(result.quotes.every((quote) => quote.matched), check.label);
    assert.equal(result.totals.quotes, check.expectedQuotes.length, check.label);
    assert.equal(result.totals.matched, check.expectedQuotes.length, check.label);
    assert.equal(result.totals.unmatched, 0, check.label);
    assert.equal(result.totals.issues, 0, check.label);
    assert.ok(!result.quotes.some((quote) => /fake|伪造二/.test(quote.text)), check.label);

    const humanRun = runCli('verify-quotes.mjs', ['--source', source, '--report', report]);
    assert.equal(humanRun.status, 0, check.label);
    assert.equal(humanRun.stderr, '', check.label);
    assert.equal(
      humanRun.stdout.split(/\r?\n/, 1)[0],
      check.verified ? 'Quote verification: PASS' : 'Quote verification: INCOMPLETE',
      check.label,
    );
    if (check.verified) {
      assert.doesNotMatch(humanRun.stdout, /INCOMPLETE/);
    } else {
      assert.match(humanRun.stdout, /Coverage: INCOMPLETE/, check.label);
      assert.match(humanRun.stdout, /unsupported HTML region\(s\)/, check.label);
      assert.doesNotMatch(humanRun.stdout, /Quote verification: PASS/, check.label);
    }
  }
});

test('CLI reports F1 ignored-tag leaks, F2 block isolation, and F3 link-resource boundaries consistently', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'novelcritic-f123-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const source = path.join(directory, 'source.md');
  const report = path.join(directory, 'report.md');
  const cases = [
    {
      label: 'F1 malformed end tag',
      text: '前言</div title="fake">正文',
      sourceText: 'fake 正文',
      status: 'incomplete',
      exit: 0,
      quotes: [],
      matched: 0,
      unmatched: 0,
      heading: 'Quote verification: INCOMPLETE',
    },
    {
      label: 'F1 ignored nested body start tag',
      text: '前言<div><body @click=x title="fake">正文</div>',
      sourceText: 'fake 正文',
      status: 'incomplete',
      exit: 0,
      quotes: [],
      matched: 0,
      unmatched: 0,
      heading: 'Quote verification: INCOMPLETE',
    },
    {
      label: 'F1 real prose retained beside malformed tags',
      text: '前“真一”</div title="fake">中“真二”<div><body @click=x title="fake2">后“真三”',
      sourceText: '真一 真二 真三 fake fake2',
      status: 'incomplete',
      exit: 0,
      quotes: ['真一', '真二', '真三'],
      matched: 3,
      unmatched: 0,
      heading: 'Quote verification: INCOMPLETE',
    },
    {
      label: 'F2 quote in separate paragraph is not swallowed',
      text: '普通正文 <div open\n\n“被吞掉的引文”后续 > 结束\n\n“可见引文”',
      sourceText: '可见引文',
      status: 'failed',
      exit: 1,
      quotes: ['被吞掉的引文', '可见引文'],
      matched: 1,
      unmatched: 1,
      heading: 'Quote verification: FAIL',
    },
    {
      label: 'F2 both real paragraph quotations match',
      text: '普通正文 <div open\n\n“被吞掉的引文”后续 > 结束\n\n“可见引文”',
      sourceText: '被吞掉的引文 可见引文',
      status: 'verified',
      exit: 0,
      quotes: ['被吞掉的引文', '可见引文'],
      matched: 2,
      unmatched: 0,
      heading: 'Quote verification: PASS',
    },
    ...[
      '参见 [记录](<script>) 后续 “真实引文”',
      "[记录](https://example.test '<script>') 后续 “真实引文”",
      '[记录](https://example.test "<script>") 后续 “真实引文”',
    ].map((text) => ({
      label: `F3 ${text}`,
      text,
      sourceText: '真实引文',
      status: 'verified',
      exit: 0,
      quotes: ['真实引文'],
      matched: 1,
      unmatched: 0,
      heading: 'Quote verification: PASS',
    })),
  ];

  for (const check of cases) {
    fs.writeFileSync(source, check.sourceText, 'utf8');
    fs.writeFileSync(report, check.text, 'utf8');
    const jsonRun = runCli('verify-quotes.mjs', ['--source', source, '--report', report, '--json']);
    assert.equal(jsonRun.status, check.exit, check.label);
    assert.equal(jsonRun.stderr, '', check.label);
    const result = JSON.parse(jsonRun.stdout);
    assert.equal(result.status, check.status, check.label);
    assert.equal(result.ok, check.exit === 0, check.label);
    assert.deepEqual(result.quotes.map((quote) => quote.text), check.quotes, check.label);
    assert.equal(result.totals.matched, check.matched, check.label);
    assert.equal(result.totals.unmatched, check.unmatched, check.label);
    assert.equal(result.coverage.complete, check.status !== 'incomplete', check.label);
    if (check.status === 'incomplete') {
      assert.ok(result.coverage.unsupportedHtmlRegions >= 1, check.label);
      assert.deepEqual(result.incompleteReasons, ['unsupported_html_content'], check.label);
    }
    if (check.status === 'verified') {
      assert.equal(result.coverage.unsupportedHtmlRegions, 0, check.label);
      assert.deepEqual(result.incompleteReasons, [], check.label);
    }
    assert.ok(!result.quotes.some((quote) => /fake/.test(quote.text)), check.label);

    const humanRun = runCli('verify-quotes.mjs', ['--source', source, '--report', report]);
    assert.equal(humanRun.status, check.exit, check.label);
    assert.equal(humanRun.stderr, '', check.label);
    assert.equal(humanRun.stdout.split(/\r?\n/, 1)[0], check.heading, check.label);
    if (check.status !== 'verified') {
      assert.doesNotMatch(humanRun.stdout, /Quote verification: PASS/, check.label);
    }
  }
});

test('CLI reports N1 blockquote flows and N2 hidden definition/reference syntax consistently', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'novelcritic-n1n2-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const source = path.join(directory, 'source.md');
  const report = path.join(directory, 'report.md');
  const incompleteCases = [
    ['> <div\n> title="fake">“真实”', [], 0],
    ['> > <div\n> > title="fake">“真实”', [], 0],
    ['><div\n>title="fake">“真实”', [], 0],
    ['> <div title="fake">\n> “正文引文”\n\n“外层可见引文”', ['外层可见引文'], 1],
  ];
  for (const [text, expectedQuotes, matched] of incompleteCases) {
    fs.writeFileSync(source, 'fake 真实 正文引文 外层可见引文', 'utf8');
    fs.writeFileSync(report, text, 'utf8');
    const jsonRun = runCli('verify-quotes.mjs', ['--source', source, '--report', report, '--json']);
    assert.equal(jsonRun.status, 0, text);
    assert.equal(jsonRun.stderr, '', text);
    const result = JSON.parse(jsonRun.stdout);
    assert.equal(result.ok, true, text);
    assert.equal(result.status, 'incomplete', text);
    assert.equal(result.coverage.complete, false, text);
    assert.equal(result.coverage.unsupportedHtmlRegions, 1, text);
    assert.deepEqual(result.incompleteReasons, ['unsupported_html_content'], text);
    assert.deepEqual(result.quotes.map((quote) => quote.text), expectedQuotes, text);
    assert.equal(result.totals.matched, matched, text);
    assert.equal(result.totals.unmatched, 0, text);
    assert.equal(result.totals.issues, 0, text);
    assert.ok(!result.quotes.some((quote) => /fake|真实|正文引文/.test(quote.text)), text);
    const humanRun = runCli('verify-quotes.mjs', ['--source', source, '--report', report]);
    assert.equal(humanRun.status, 0, text);
    assert.equal(humanRun.stderr, '', text);
    assert.equal(humanRun.stdout.split(/\r?\n/, 1)[0], 'Quote verification: INCOMPLETE', text);
    assert.match(humanRun.stdout, /Coverage: INCOMPLETE/, text);
    assert.doesNotMatch(humanRun.stdout, /Quote verification: PASS/, text);
  }

  const verifiedCases = [
    ['[ref]: /url \'标题 “fake”\'\n\n“真实”', ['真实']],
    ['[“fake”]: /url\n\n“真实”', ['真实']],
    ['[ref]: /url "fake title"\n\n“真实”', ['真实']],
    ['[可见][“fake”] 后续 “真实”\n\n[“fake”]: /url', ['真实']],
    ['![可见][“fake”] 后续 “真实”\n\n[“fake”]: /url', ['真实']],
    ['[可见][<script>] 后续 “真实”\n\n[<script>]: /url', ['真实']],
    ['[可见][<style>] 后续 “真实”\n\n[<style>]: /url', ['真实']],
    ['[“可见标签”][ref] 后续 “真实”\n\n[ref]: /url "title “fake”"', ['可见标签', '真实']],
    ['![“图片标签”][ref] 后续 “真实”\n\n[ref]: /url "title “fake”"', ['图片标签', '真实']],
    ['[可见][“fake”] 后续 “真实”', ['fake', '真实']],
  ];
  for (const [text, expectedQuotes] of verifiedCases) {
    fs.writeFileSync(source, 'fake fake title 真实 可见标签 图片标签\n', 'utf8');
    fs.writeFileSync(report, text, 'utf8');
    const jsonRun = runCli('verify-quotes.mjs', ['--source', source, '--report', report, '--json']);
    assert.equal(jsonRun.status, 0, text);
    assert.equal(jsonRun.stderr, '', text);
    const result = JSON.parse(jsonRun.stdout);
    assert.equal(result.ok, true, text);
    assert.equal(result.status, 'verified', text);
    assert.equal(result.coverage.complete, true, text);
    assert.equal(result.coverage.unsupportedHtmlRegions, 0, text);
    assert.deepEqual(result.quotes.map((quote) => quote.text), expectedQuotes, text);
    assert.ok(result.quotes.every((quote) => quote.matched), text);
    assert.equal(result.totals.matched, expectedQuotes.length, text);
    assert.equal(result.totals.unmatched, 0, text);
    assert.deepEqual(result.issues, [], text);
    if (!expectedQuotes.includes('fake')) {
      assert.ok(!result.quotes.some((quote) => quote.text.includes('fake')), text);
    }
    const humanRun = runCli('verify-quotes.mjs', ['--source', source, '--report', report]);
    assert.equal(humanRun.status, 0, text);
    assert.equal(humanRun.stderr, '', text);
    assert.equal(humanRun.stdout.split(/\r?\n/, 1)[0], 'Quote verification: PASS', text);
  }
});

test('existing review modes and both report depths remain documented', () => {
  const modes = readPackageFile('references/modes.md');
  for (const heading of [
    '## A. Reader-only mode',
    '## B. Strict editor mode',
    '## C. Volume-structure mode',
    '## D. Continuity-check mode',
    '## E. Version-comparison mode',
    '## F. Hybrid review (editor + reader perspectives)',
  ]) {
    assert.ok(modes.includes(heading), `missing documented mode heading: ${heading}`);
  }

  const template = readPackageFile('references/output-template.md');
  assert.match(template, /^## Standard report skeleton/m);
  assert.match(template, /^## Deep report skeleton/m);
  assert.match(template, /### 3\.1 情节与结构/);
  assert.match(template, /### 3\.6 阅读体验/);
  assert.match(template, /### 3\.8 人物行为与连续性专项/);
  for (let section = 1; section <= 9; section += 1) {
    const matches = [...template.matchAll(new RegExp(`^## ${section}\\. `, 'gm'))];
    assert.equal(matches.length, 2, `expected exactly two depth templates for section ${section}`);
  }
});

test('hybrid report contract separates perspectives without changing the nine-section scored report', () => {
  const skill = readPackageFile('SKILL.md');
  const modes = readPackageFile('references/modes.md');
  const template = readPackageFile('references/output-template.md');
  const procedure = readPackageFile('references/evaluation-procedure.md');
  const evals = JSON.parse(readPackageFile('evals/evals.json'));

  assert.match(skill, /- \*\*Hybrid review\*\* — one scored standard\/deep report/);
  assert.match(skill, /编辑视角评价` and `读者视角评价`/);
  assert.match(modes, /one reviewer wearing two clearly labeled lenses, not two agents/);
  assert.match(modes, /Keep both judgments rather than averaging them/);
  assert.match(modes, /Do not force a disagreement/);
  assert.match(modes, /Do not pretend to be ignorant of supplied later material/);
  assert.match(modes, /Keep the fixed six dimensions, maxima, integer scores, arithmetic total/);
  assert.match(template, /^### 3\.7 编辑视角与读者视角（仅混合审阅）/m);
  assert.match(template, /^### 3\.9 编辑视角与读者视角（仅混合审阅）/m);
  assert.match(template, /\*\*编辑视角评价：\*\*/);
  assert.match(template, /\*\*读者视角评价：\*\*/);
  assert.match(template, /视角一致或分歧说明/);
  assert.match(template, /Do not add this subsection to the default report or other modes/);
  assert.match(template, /not a second scorecard/);
  assert.match(procedure, /3\.7 standard \/ 3\.9 deep/);
  assert.match(procedure, /no new top-level section/);
  assert.match(procedure, /unchanged by the perspective split/);

  const hybridEval = evals.evals.find((item) => /hybrid review/i.test(item.prompt));
  assert.ok(hybridEval, 'hybrid review eval case is missing');
  assert.ok(hybridEval.files.includes('examples/sample-chapter.md'));
  assert.match(hybridEval.expected_output, /nine-section/);
  assert.match(hybridEval.expected_output, /3\.7/);
  assert.match(hybridEval.expected_output, /编辑视角评价/);
  assert.match(hybridEval.expected_output, /读者视角评价/);
  assert.match(hybridEval.expected_output, /不假装|without pretending to be ignorant/i);
});

test('skill defines fail-closed handling for empty and partially read text', () => {
  const skill = readPackageFile('SKILL.md');
  const procedure = readPackageFile('references/evaluation-procedure.md');
  assert.match(skill, /If no reviewable text is supplied \(missing, empty, whitespace-only/);
  assert.match(skill, /ask the user to paste or attach the text/);
  assert.match(skill, /If the text is too long to read completely in the available context/);
  assert.match(skill, /never issue a total from a partial read/);
  assert.match(procedure, /If no reviewable text was supplied, no score, quotation, or total was invented/);
  assert.match(procedure, /If a long text was only partly read/);
});

test('installer produces a self-contained skill copy without dev memory or benchmark artifacts', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'novelcritic-install-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const destination = path.join(directory, 'novelcritic');
  const installed = runCli('install-skill.mjs', ['--dest', destination]);
  assert.equal(installed.status, 0, installed.stderr);
  assert.match(installed.stdout, /Installed NovelCritic to /);

  const installedSkill = fs.readFileSync(path.join(destination, 'SKILL.md'), 'utf8');
assert.match(installedSkill, /^\s+version:\s*["']?0\.2\.1["']?\s*$/m);
  assert.equal(fs.existsSync(path.join(destination, 'AGENTS.md')), false);
  assert.equal(fs.existsSync(path.join(destination, '.dsh')), false);
  assert.equal(fs.existsSync(path.join(destination, 'tests', 'results', 'FINAL-TEST-REPORT.md')), false);
  assert.equal(fs.existsSync(path.join(destination, 'tests', 'results', 'README.md')), true);
  const privateFiles = ['.env', 'private.pem', 'AGENTS.local.md', 'novelcritic-reviews/a.md',
    '_recall-precheck/input.txt', 'references/extra.md', 'tests/results/local.sqlite'];
  for (const rel of privateFiles) {
    fs.mkdirSync(path.dirname(path.join(destination, rel)), { recursive: true });
    fs.writeFileSync(path.join(destination, rel), 'synthetic canary');
  }
  const clean = path.join(directory, 'clean', 'novelcritic');
  const copied = spawnSync(process.execPath, [path.join(destination, 'scripts/install-skill.mjs'),
    '--dest', clean], { encoding: 'utf8' });
  assert.equal(copied.status, 0, copied.stderr);
  for (const rel of privateFiles) assert.equal(fs.existsSync(path.join(clean, rel)), false);
  for (const rel of ['package-lock.json'])
    assert.ok(fs.existsSync(path.join(clean, rel)));
  const report = validateSkill(destination);
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.warnings, []);
assert.equal(report.stats.version, '0.2.1');
  assert.equal(fs.existsSync(path.join(destination, 'node_modules', 'micromark', 'package.json')), true);
  assert.equal(fs.existsSync(path.join(destination, 'node_modules', 'parse5', 'package.json')), true);
  assert.equal(fs.existsSync(path.join(destination, 'node_modules', 'entities', 'package.json')), true);
  const source = path.join(directory, 'source.md');
  const draft = path.join(directory, 'report.md');
  fs.writeFileSync(source, '灯还亮着。\n', 'utf8');
  fs.writeFileSync(draft, '引文：“灯还亮着。”\n', 'utf8');
  const verified = spawnSync(process.execPath, [
    path.join(destination, 'scripts', 'verify-quotes.mjs'),
    '--source', source,
    '--report', draft,
    '--json',
  ], { cwd: directory, encoding: 'utf8', windowsHide: true });
  assert.equal(verified.status, 0, verified.stderr);
  assert.equal(JSON.parse(verified.stdout).ok, true);
});

test('skill package passes structural validation', () => {
  const report = validateSkill(PACKAGE_ROOT);
  assert.deepEqual(report.errors, []);
  assert.equal(report.ok, true);
assert.equal(report.stats.version, '0.2.1');
  assert.equal(JSON.parse(readPackageFile('package.json')).version, report.stats.version);
  assert.equal(JSON.parse(readPackageFile('rubric.json')).version, report.stats.version);
  assert.equal(JSON.parse(readPackageFile('rubric.json')).scoring_method, 'six-dimension-100-v1');
});
