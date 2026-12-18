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
  assert.match(installedSkill, /^\s+version:\s*["']?0\.1\.2["']?\s*$/m);
  assert.equal(fs.existsSync(path.join(destination, 'AGENTS.md')), false);
  assert.equal(fs.existsSync(path.join(destination, '.dsh')), false);
  assert.equal(fs.existsSync(path.join(destination, 'tests', 'results', 'FINAL-TEST-REPORT.md')), false);
  assert.equal(fs.existsSync(path.join(destination, 'tests', 'results', 'README.md')), true);
  const report = validateSkill(destination);
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.warnings, []);
  assert.equal(report.stats.version, '0.1.2');
});

test('skill package passes structural validation', () => {
  const report = validateSkill(PACKAGE_ROOT);
  assert.deepEqual(report.errors, []);
  assert.equal(report.ok, true);
  assert.equal(report.stats.version, '0.1.2');
  assert.equal(JSON.parse(readPackageFile('package.json')).version, report.stats.version);
  assert.equal(JSON.parse(readPackageFile('rubric.json')).version, report.stats.version);
  assert.equal(JSON.parse(readPackageFile('rubric.json')).scoring_method, 'six-dimension-100-v1');
});
