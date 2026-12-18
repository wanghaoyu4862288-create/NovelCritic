#!/usr/bin/env node
/**
 * NovelCritic scoring engine.
 *
 * This is an optional convenience tool. A reviewer may compute the same total
 * by adding the six integer dimension scores. The authoritative maxima live in
 * rubric.json and are also documented in references/scoring-rubric.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const RUBRIC_FILE = path.resolve(SCRIPT_DIR, '..', 'rubric.json');
export const RUBRIC = JSON.parse(fs.readFileSync(RUBRIC_FILE, 'utf8'));

export const DIMENSIONS = Object.freeze(
  RUBRIC.dimensions.map((dimension) => Object.freeze({ ...dimension })),
);
export const GRADE_BANDS = Object.freeze(
  RUBRIC.grade_bands.map((band) => Object.freeze({ ...band })),
);
export const DIMENSION_BANDS = Object.freeze(
  RUBRIC.dimension_bands.map((band) => Object.freeze({ ...band })),
);
export const CALIBRATION_TARGETS = Object.freeze({ ...RUBRIC.calibration_targets });

function fail(message) {
  throw new Error(message);
}

/**
 * Fail fast if the rubric file itself is malformed. This protects every caller
 * from silently scoring against a 99-point or duplicated-dimension table.
 */
export function assertRubricIntegrity() {
  if (!Array.isArray(DIMENSIONS) || DIMENSIONS.length !== 6) {
    fail('rubric.json must define exactly six scoring dimensions');
  }
  const keys = new Set();
  let total = 0;
  for (const dimension of DIMENSIONS) {
    if (typeof dimension.key !== 'string' || dimension.key.trim() === '') {
      fail('every dimension needs a non-empty key');
    }
    if (keys.has(dimension.key)) fail(`duplicate dimension key: ${dimension.key}`);
    keys.add(dimension.key);
    if (!Number.isInteger(dimension.max) || dimension.max <= 0) {
      fail(`dimension "${dimension.key}" needs a positive integer max`);
    }
    total += dimension.max;
  }
  if (total !== 100) fail(`dimension maxima must total 100, got ${total}`);
  if (!Array.isArray(GRADE_BANDS) || GRADE_BANDS.length === 0) {
    fail('rubric.json must define overall grade bands');
  }
  const covered = new Set();
  for (const band of GRADE_BANDS) {
    if (!Number.isInteger(band.min) || !Number.isInteger(band.max) || band.min > band.max) {
      fail('invalid overall grade band');
    }
    for (let point = band.min; point <= band.max; point += 1) covered.add(point);
  }
  for (let point = 0; point <= 100; point += 1) {
    if (!covered.has(point)) fail(`overall grade bands do not cover score ${point}`);
  }
  if (!Array.isArray(DIMENSION_BANDS) || DIMENSION_BANDS.length === 0) {
    fail('rubric.json must define dimension bands');
  }
  const ratios = DIMENSION_BANDS.map((band) => band.min_ratio);
  if (ratios.some((ratio) => typeof ratio !== 'number' || ratio < 0 || ratio > 1)) {
    fail('dimension band thresholds must be numbers from 0 to 1');
  }
  for (let i = 1; i < ratios.length; i += 1) {
    if (ratios[i] > ratios[i - 1]) fail('dimension bands must be ordered from highest threshold to lowest');
  }
  if (ratios.at(-1) !== 0) fail('dimension bands must end with a 0 threshold');
  return { dimensions: DIMENSIONS.length, total };
}

assertRubricIntegrity();

export function dimensionBandFor(score, max) {
  const ratio = score / max;
  return DIMENSION_BANDS.find((band) => ratio >= band.min_ratio) ?? null;
}

export function gradeForTotal(total) {
  return GRADE_BANDS.find((band) => total >= band.min && total <= band.max) ?? null;
}

function extractScores(input) {
  if (input && typeof input === 'object' && !Array.isArray(input)) {
    if (input.scores && typeof input.scores === 'object' && !Array.isArray(input.scores)) {
      return input.scores;
    }
    if (input.dimensions && typeof input.dimensions === 'object' && !Array.isArray(input.dimensions)) {
      return input.dimensions;
    }
  }
  return input;
}

/**
 * Validate six integer scores and return them in canonical key order.
 * @param {object|Record<string, number>} input A score map, or an object containing a `scores` map.
 */
export function validateDimensionScores(input) {
  const raw = extractScores(input);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    fail('scores must be an object with six dimension keys');
  }
  const expected = DIMENSIONS.map((dimension) => dimension.key);
  const unknown = Object.keys(raw).filter((key) => !expected.includes(key));
  if (unknown.length > 0) fail(`unknown dimension key(s): ${unknown.join(', ')}`);
  if (expected.length !== 6) fail('the fixed scoring model must contain six dimensions');
  const normalized = {};
  for (const dimension of DIMENSIONS) {
    if (!Object.hasOwn(raw, dimension.key)) fail(`missing dimension: ${dimension.key}`);
    const score = raw[dimension.key];
    if (typeof score !== 'number' || !Number.isInteger(score)) {
      fail(`score for "${dimension.key}" must be an integer`);
    }
    if (score < 0 || score > dimension.max) {
      fail(`score for "${dimension.key}" must be between 0 and ${dimension.max}`);
    }
    normalized[dimension.key] = score;
  }
  return normalized;
}

/**
 * Compute the overall score strictly as the sum of the six dimension scores.
 */
export function computeResult(input) {
  const scores = validateDimensionScores(input);
  const dimensions = DIMENSIONS.map((dimension) => {
    const score = scores[dimension.key];
    const band = dimensionBandFor(score, dimension.max);
    return {
      key: dimension.key,
      label: dimension.label,
      label_zh: dimension.label_zh,
      score,
      max: dimension.max,
      band: band?.label ?? null,
      band_zh: band?.label_zh ?? null,
    };
  });
  const total = dimensions.reduce((sum, dimension) => sum + dimension.score, 0);
  const grade = gradeForTotal(total);
  return {
    scoring_method: RUBRIC.scoring_method,
    rubric_version: RUBRIC.version,
    scores,
    dimensions,
    total,
    grade: grade?.label ?? null,
    grade_zh: grade?.label_zh ?? null,
  };
}

function readStdin() {
  return new Promise((resolve, reject) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => {
      data += chunk;
    });
    process.stdin.on('end', () => resolve(data));
    process.stdin.on('error', reject);
  });
}

function usage() {
  return [
    'Usage: node scripts/score.mjs [--json] [scores.json|-]',
    '',
    'Input: {"plot_structure":17,"character":17,"narrative_rhythm":13,',
    '        "language":16,"world_consistency":12,"reading_experience":8}',
    '       or {"scores": { ...the same six keys... }}',
    '',
    'Options:',
    '  --json    print the machine-readable result',
    '  --help    show this help',
    '  -         read JSON from stdin (default when no file is given)',
  ].join('\n');
}

function printHuman(result) {
  const rows = result.dimensions.map((dimension) => {
    const label = `${dimension.label} (${dimension.label_zh})`;
    return [
      label.padEnd(44),
      String(dimension.score).padStart(5),
      String(dimension.max).padStart(4),
      `  ${dimension.band_zh} / ${dimension.band}`,
    ].join('');
  });
  process.stdout.write(
    `${rows.join('\n')}\n\nTotal: ${result.total}/100 — ${result.grade_zh} / ${result.grade}\n`,
  );
}

async function main(argv) {
  const args = argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(`${usage()}\n`);
    return;
  }
  const knownOptions = new Set(['--json', '--help', '-h']);
  for (const arg of args) {
    if (arg.startsWith('-') && arg !== '-' && !knownOptions.has(arg)) {
      throw new Error(`unknown option: ${arg}`);
    }
  }
  const json = args.includes('--json');
  const positional = args.filter((arg) => !arg.startsWith('-') || arg === '-');
  if (positional.length > 1) throw new Error('only one input file is accepted');
  const inputPath = positional[0] ?? '-';
  const text = (inputPath === '-' ? await readStdin() : fs.readFileSync(inputPath, 'utf8'))
    .replace(/^\uFEFF/, '');
  if (text.trim() === '') throw new Error('no JSON input received');
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new Error(`input is not valid JSON: ${error.message}`);
  }
  if (parsed && typeof parsed === 'object' && parsed.total !== undefined) {
    // A supplied total is accepted only when it already matches the sum.
    const computed = computeResult(parsed);
    if (parsed.total !== computed.total) {
      throw new Error(`supplied total ${parsed.total} does not equal the six-dimension sum ${computed.total}`);
    }
  }
  const result = computeResult(parsed);
  if (json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  else printHuman(result);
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
    process.stderr.write(`novelcritic score: ${error.message}\n`);
    process.exitCode = 1;
  });
}
