#!/usr/bin/env node
/**
 * Analyse machine-readable NovelCritic review results for the stability tests.
 *
 * This script does not call a model. Reviews are produced separately in fresh
 * sessions; this tool validates their scores, computes observed differences,
 * and applies the documented calibration targets. It never adjusts scores.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CALIBRATION_TARGETS, computeResult } from './score.mjs';

function fail(message) {
  throw new Error(message);
}

export function loadReviewResult(fileOrObject) {
  let data = fileOrObject;
  if (typeof fileOrObject === 'string') {
    const text = fs.readFileSync(fileOrObject, 'utf8').replace(/^\uFEFF/, '');
    try {
      data = JSON.parse(text);
    } catch (error) {
      fail(`${fileOrObject} is not valid JSON: ${error.message}`);
    }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    fail('a calibration result must be a JSON object');
  }
  const result = computeResult(data);
  if (data.total !== undefined && data.total !== result.total) {
    fail(`supplied total ${data.total} does not equal the six-dimension sum ${result.total}`);
  }
  if (data.scoring_method !== undefined && data.scoring_method !== result.scoring_method) {
    fail(`result uses scoring_method "${data.scoring_method}", expected "${result.scoring_method}"`);
  }
  return {
    label: data.run ?? data.label ?? (typeof fileOrObject === 'string' ? path.basename(fileOrObject) : 'result'),
    scores: result.scores,
    total: result.total,
    grade: result.grade,
    grade_zh: result.grade_zh,
    raw: data,
  };
}

function validateResults(results, label, minimum) {
  if (!Array.isArray(results) || results.length < minimum) {
    fail(`${label} requires at least ${minimum} review results`);
  }
  // Normalize both file paths and result-shaped objects. Accepting objects
  // without validation let a forged or stale total bypass the scoring engine.
  return results.map((result) => loadReviewResult(result));
}

/**
 * Test 1: the same text reviewed in independent sessions.
 */
export function analyzeRepeat(repeatResults, {
  totalRangeTarget = CALIBRATION_TARGETS.repeat_total_range,
  dimensionRangeTarget = CALIBRATION_TARGETS.repeat_dimension_range,
} = {}) {
  const results = validateResults(repeatResults, 'repeat', 3);
  const totals = results.map((result) => result.total);
  const totalRange = Math.max(...totals) - Math.min(...totals);
  const keys = Object.keys(results[0].scores);
  const dimensionRanges = {};
  for (const key of keys) {
    const values = results.map((result) => result.scores[key]);
    dimensionRanges[key] = Math.max(...values) - Math.min(...values);
  }
  const dimensionRange = Math.max(...Object.values(dimensionRanges));
  const totalRangePass = totalRange <= totalRangeTarget;
  const dimensionRangePass = dimensionRange <= dimensionRangeTarget;
  return {
    kind: 'repeat',
    passed: totalRangePass && dimensionRangePass,
    targets: {
      totalRange: totalRangeTarget,
      dimensionRange: dimensionRangeTarget,
    },
    observed: {
      totals,
      totalRange,
      dimensionRanges,
      dimensionRange,
    },
    checks: {
      totalRange: totalRangePass,
      dimensionRange: dimensionRangePass,
      textualCoherence: 'manual',
    },
    manualChecks: [
      'Compare top strengths: they should substantially overlap rather than contradict each other.',
      'Compare top issues: no two reviews should make mutually exclusive factual claims about the same passage.',
    ],
  };
}

/**
 * Test 2: three texts expected to represent strong, mixed and weak quality,
 * passed in that order.
 */
export function analyzeLadder(ladderResults, {
  minSpread = CALIBRATION_TARGETS.ladder_min_spread,
  middleBand = CALIBRATION_TARGETS.ladder_middle_band,
} = {}) {
  const results = validateResults(ladderResults, 'ladder', 3);
  if (results.length !== 3) fail('ladder requires exactly three results: strong, mixed, weak');
  const [strong, mixed, weak] = results;
  const totals = results.map((result) => result.total);
  const spread = strong.total - weak.total;
  const strictlyOrdered = strong.total > mixed.total && mixed.total > weak.total;
  const allInMiddleBand = totals.every((total) => total >= middleBand[0] && total <= middleBand[1]);
  return {
    kind: 'ladder',
    passed: strictlyOrdered && spread >= minSpread && !allInMiddleBand,
    targets: {
      order: 'strong > mixed > weak',
      minSpread,
      allThreeInMiddleBandAllowed: false,
      middleBand,
    },
    observed: {
      labels: results.map((result) => result.label),
      totals,
      spread,
      strictlyOrdered,
      allInMiddleBand,
    },
    checks: {
      strictlyOrdered,
      spread: spread >= minSpread,
      notAllInMiddleBand: !allInMiddleBand,
    },
    manualChecks: [
      'Read the rationales, not only the totals: confirm that deductions follow the actual writing.',
      'If the order fails, do not swap scores to make the test pass. Record the miss and inspect the rubric.',
    ],
  };
}

/**
 * Test 3: two versions compared under blind conditions. There is no automatic
 * pass/fail: improvement is a qualitative judgment informed by the deltas.
 */
export function analyzeVersions(versionResults) {
  const results = validateResults(versionResults, 'versions', 2);
  if (results.length !== 2) fail('versions requires exactly two results');
  const [first, second] = results;
  const dimensionDeltas = {};
  for (const key of Object.keys(first.scores)) {
    dimensionDeltas[key] = second.scores[key] - first.scores[key];
  }
  const totalDelta = second.total - first.total;
  return {
    kind: 'versions',
    passed: null,
    observed: {
      labels: results.map((result) => result.label),
      totals: [first.total, second.total],
      totalDelta,
      dimensionDeltas,
      direction: totalDelta > 0 ? 'second higher' : totalDelta < 0 ? 'second lower' : 'tie',
    },
    manualChecks: [
      'Confirm which text is actually the revision and inspect the real edits before interpreting the direction.',
      'Check whether each gain matches an edit and whether any new loss matches an introduced problem.',
      'Ignore version labels and publication order when making the preference judgment.',
      'A lower or equal second score is a legitimate result, not a failure of the test.',
    ],
  };
}

function printRepeat(result) {
  const lines = [
    `Repeat review (targets: total range <= ${result.targets.totalRange}, dimension range <= ${result.targets.dimensionRange})`,
    `  totals: ${result.observed.totals.join(', ')} | range ${result.observed.totalRange}`,
    `  dimension ranges: ${Object.entries(result.observed.dimensionRanges)
      .map(([key, value]) => `${key}=${value}`).join(', ')}`,
    `  numeric target: ${result.passed ? 'PASS' : 'FAIL'}`,
    '  strengths/issues overlap: MANUAL CHECK',
  ];
  process.stdout.write(`${lines.join('\n')}\n`);
}

function printLadder(result) {
  const lines = [
    `Quality ladder (expected strong > mixed > weak; min spread ${result.targets.minSpread})`,
    `  totals (${result.observed.labels.join(', ')}): ${result.observed.totals.join(', ')} | spread ${result.observed.spread}`,
    `  ordered: ${result.observed.strictlyOrdered ? 'yes' : 'no'} | all 80-90: ${result.observed.allInMiddleBand ? 'yes' : 'no'}`,
    `  target: ${result.passed ? 'PASS' : 'FAIL'}`,
    '  rationale check: MANUAL CHECK',
  ];
  process.stdout.write(`${lines.join('\n')}\n`);
}

function printVersions(result) {
  const lines = [
    'Version comparison (no automatic pass/fail)',
    `  totals (${result.observed.labels.join(', ')}): ${result.observed.totals.join(', ')} | delta ${result.observed.totalDelta}`,
    `  dimension deltas: ${Object.entries(result.observed.dimensionDeltas)
      .map(([key, value]) => `${key}=${value > 0 ? '+' : ''}${value}`).join(', ')}`,
    '  interpret direction against the actual edits. Manual check required.',
  ];
  process.stdout.write(`${lines.join('\n')}\n`);
}

function usage() {
  return [
    'Usage:',
    '  node scripts/calibration.mjs repeat <session-a.json> <session-b.json> <session-c.json>',
    '  node scripts/calibration.mjs ladder <strong.json> <mixed.json> <weak.json>',
    '  node scripts/calibration.mjs versions <earlier.json> <later.json>',
    '',
    'Each JSON file contains at least:',
    '  {"scores": { six dimension keys }, "label": "run label"}',
    '  total, if present, must equal the sum of the six scores.',
    '',
    'Add --json for machine-readable output. Exit code 1 means a numeric',
    'repeat or ladder target was missed; version comparison has no pass/fail.',
  ].join('\n');
}

async function main(argv) {
  const args = argv.slice(2);
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    process.stdout.write(`${usage()}\n`);
    return;
  }
  const json = args.includes('--json');
  const knownOptions = new Set(['--json', '--help', '-h']);
  for (const arg of args) {
    if (arg.startsWith('-') && !knownOptions.has(arg)) fail(`unknown option: ${arg}`);
  }
  const positional = args.filter((arg) => !arg.startsWith('-'));
  const [command, ...files] = positional;

  if (command === 'repeat') {
    const result = analyzeRepeat(files.map((file) => loadReviewResult(file)));
    if (json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    else printRepeat(result);
    if (!result.passed) process.exitCode = 1;
    return;
  }
  if (command === 'ladder') {
    if (files.length !== 3) fail('ladder requires exactly three files');
    const result = analyzeLadder(files.map((file) => loadReviewResult(file)));
    if (json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    else printLadder(result);
    if (!result.passed) process.exitCode = 1;
    return;
  }
  if (command === 'versions') {
    if (files.length !== 2) fail('versions requires exactly two files');
    const result = analyzeVersions(files.map((file) => loadReviewResult(file)));
    if (json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    else printVersions(result);
    return;
  }
  fail(`unknown command "${command}"`);
}

const isMain = (() => {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return fs.realpathSync(entry) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (isMain) {
  main(process.argv).catch((error) => {
    process.stderr.write(`novelcritic calibration: ${error.message}\n`);
    process.exitCode = 1;
  });
}
