#!/usr/bin/env node
/**
 * Append-only review history for NovelCritic.
 *
 * Old records are never edited. A re-review is a new record that points back
 * with previous_review_id. The history file lives in the author's workspace,
 * not inside the installed skill, and is optional.
 */
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { computeResult, DIMENSIONS, RUBRIC } from './score.mjs';

export const HISTORY_SCHEMA_VERSION = 1;
export const SCORING_METHOD = RUBRIC.scoring_method;
const REPORT_MODES = new Set(['standard', 'deep']);
const CONFIDENCE_LEVELS = new Set(['high', 'medium', 'low']);
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

function fail(message) {
  throw new Error(message);
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function requireString(value, field) {
  if (typeof value !== 'string' || value.trim() === '') fail(`"${field}" must be a non-empty string`);
  return value.trim();
}

function requireStringArray(value, field, { minItems = 0 } = {}) {
  if (!Array.isArray(value)) fail(`"${field}" must be an array of strings`);
  if (value.length < minItems) fail(`"${field}" must contain at least ${minItems} item(s)`);
  for (const item of value) {
    if (typeof item !== 'string' || item.trim() === '') {
      fail(`"${field}" must contain only non-empty strings`);
    }
  }
  return value.map((item) => item.trim());
}

function newReviewId() {
  return `r-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`;
}

export function createEmptyHistory({ book = '', now = new Date().toISOString() } = {}) {
  return {
    schema_version: HISTORY_SCHEMA_VERSION,
    scoring_method: SCORING_METHOD,
    book: typeof book === 'string' ? book : '',
    created_at: now,
    records: [],
    reference_chapters: [],
  };
}

function validateHistoryShape(history, fileLabel = 'history') {
  if (!isPlainObject(history)) fail(`${fileLabel} must contain a JSON object`);
  if (history.schema_version !== HISTORY_SCHEMA_VERSION) {
    fail(`${fileLabel} uses unsupported schema_version ${history.schema_version}`);
  }
  if (history.scoring_method !== SCORING_METHOD) {
    fail(
      `${fileLabel} uses scoring_method "${history.scoring_method}"; this version requires "${SCORING_METHOD}"`,
    );
  }
  if (!Array.isArray(history.records)) fail(`${fileLabel}.records must be an array`);
  if (!Array.isArray(history.reference_chapters)) fail(`${fileLabel}.reference_chapters must be an array`);
  const ids = new Set();
  for (const record of history.records) {
    if (!isPlainObject(record)) fail(`${fileLabel} contains a non-object record`);
    if (typeof record.review_id !== 'string' || !ID_PATTERN.test(record.review_id)) {
      fail(`${fileLabel} contains an invalid review_id`);
    }
    if (ids.has(record.review_id)) fail(`${fileLabel} contains duplicate review_id "${record.review_id}"`);
    ids.add(record.review_id);
  }
  return history;
}

export function loadHistory(file) {
  if (!fs.existsSync(file)) return null;
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch (error) {
    fail(`could not read history ${file}: ${error.message}`);
  }
  return validateHistoryShape(parsed, file);
}

export function initHistory(file, { book = '', force = false, now = new Date().toISOString() } = {}) {
  if (fs.existsSync(file) && !force) {
    fail(`history already exists at ${file}; refusing to overwrite it without --force`);
  }
  const history = createEmptyHistory({ book, now });
  writeHistory(file, history);
  return history;
}

function writeHistory(file, history) {
  const directory = path.dirname(file);
  fs.mkdirSync(directory, { recursive: true });
  const temporary = `${file}.${process.pid}.${Date.now().toString(36)}.tmp`;
  try {
    fs.writeFileSync(temporary, `${JSON.stringify(history, null, 2)}\n`, 'utf8');
    fs.renameSync(temporary, file);
  } catch (error) {
    try {
      fs.rmSync(temporary, { force: true });
    } catch {
      // Best-effort cleanup only; report the original write error.
    }
    throw error;
  }
}

/**
 * Normalize and validate a user-supplied review record. The total and grade
 * are recomputed by the engine; if supplied values disagree, the record is
 * rejected instead of silently rewritten.
 */
export function normalizeRecord(input, {
  existingRecords = [],
  now = new Date().toISOString(),
} = {}) {
  if (!isPlainObject(input)) fail('review record must be a JSON object');
  const allowed = new Set([
    'review_id',
    'chapter',
    'chapter_version',
    'reviewed_at',
    'report_mode',
    'confidence',
    'review_mode',
    'is_rereview',
    'previous_review_id',
    'scores',
    'total',
    'grade',
    'grade_zh',
    'maxima',
    'scoring_method',
    'strengths',
    'issues',
    'scoring_basis',
    'text_sha256',
    'notes',
  ]);
  const unknown = Object.keys(input).filter((key) => !allowed.has(key));
  if (unknown.length > 0) fail(`unknown review record field(s): ${unknown.join(', ')}`);

  const result = computeResult(input.scores);
  if (input.total !== undefined && input.total !== result.total) {
    fail(`supplied total ${input.total} does not equal the six-dimension sum ${result.total}`);
  }
  if (input.grade !== undefined && input.grade !== result.grade) {
    fail(`supplied grade "${input.grade}" does not match the computed grade "${result.grade}"`);
  }
  if (input.grade_zh !== undefined && input.grade_zh !== result.grade_zh) {
    fail(`supplied grade_zh "${input.grade_zh}" does not match the computed grade "${result.grade_zh}"`);
  }
  if (input.scoring_method !== undefined && input.scoring_method !== SCORING_METHOD) {
    fail(`supplied scoring_method must be "${SCORING_METHOD}"`);
  }
  if (input.maxima !== undefined) {
    const expected = Object.fromEntries(DIMENSIONS.map((dimension) => [dimension.key, dimension.max]));
    const maximaKeys = Object.keys(input.maxima ?? {});
    const maximaValid = maximaKeys.length === DIMENSIONS.length
      && DIMENSIONS.every((dimension) => input.maxima[dimension.key] === expected[dimension.key]);
    if (!maximaValid) {
      fail('supplied maxima do not match rubric.json');
    }
  }

  const reviewId = input.review_id === undefined
    ? newReviewId()
    : requireString(input.review_id, 'review_id');
  if (!ID_PATTERN.test(reviewId)) fail('review_id must use only letters, digits, ".", "_", ":" or "-" (max 128 chars)');
  if (existingRecords.some((record) => record.review_id === reviewId)) {
    fail(`review_id "${reviewId}" already exists; history is append-only`);
  }

  const reviewedAt = requireString(input.reviewed_at, 'reviewed_at');
  if (Number.isNaN(Date.parse(reviewedAt))) {
    fail('reviewed_at must be a parseable date or ISO-8601 timestamp');
  }
  if (!REPORT_MODES.has(input.report_mode)) fail('report_mode must be "standard" or "deep"');
  if (!CONFIDENCE_LEVELS.has(input.confidence)) fail('confidence must be "high", "medium" or "low"');
  if (typeof input.is_rereview !== 'boolean') fail('is_rereview must be true or false');

  let previousReviewId = null;
  if (input.is_rereview) {
    previousReviewId = requireString(input.previous_review_id, 'previous_review_id');
    if (!existingRecords.some((record) => record.review_id === previousReviewId)) {
      fail(`previous_review_id "${previousReviewId}" does not exist in this history`);
    }
  } else if (input.previous_review_id !== undefined && input.previous_review_id !== null) {
    fail('previous_review_id requires is_rereview: true');
  }

  let reviewMode = 'default';
  if (input.review_mode !== undefined) {
    reviewMode = requireString(input.review_mode, 'review_mode');
  }
  let textSha256 = null;
  if (input.text_sha256 !== undefined) {
    if (typeof input.text_sha256 !== 'string' || !/^[a-fA-F0-9]{64}$/.test(input.text_sha256)) {
      fail('text_sha256 must be 64 hexadecimal characters');
    }
    textSha256 = input.text_sha256.toLowerCase();
  }
  let notes = '';
  if (input.notes !== undefined) {
    if (typeof input.notes !== 'string') fail('"notes" must be a string');
    notes = input.notes;
  }

  return {
    review_id: reviewId,
    chapter: requireString(input.chapter, 'chapter'),
    chapter_version: requireString(input.chapter_version, 'chapter_version'),
    reviewed_at: reviewedAt,
    report_mode: input.report_mode,
    confidence: input.confidence,
    review_mode: reviewMode,
    is_rereview: input.is_rereview,
    previous_review_id: previousReviewId,
    scores: result.scores,
    maxima: Object.fromEntries(DIMENSIONS.map((dimension) => [dimension.key, dimension.max])),
    total: result.total,
    grade: result.grade,
    grade_zh: result.grade_zh,
    scoring_method: SCORING_METHOD,
    strengths: requireStringArray(input.strengths, 'strengths'),
    issues: requireStringArray(input.issues, 'issues'),
    scoring_basis: requireStringArray(input.scoring_basis, 'scoring_basis', { minItems: 1 }),
    ...(textSha256 === null ? {} : { text_sha256: textSha256 }),
    ...(notes === '' ? {} : { notes }),
    recorded_at: now,
  };
}

export function appendReview(file, input, {
  book = '',
  now = new Date().toISOString(),
} = {}) {
  let history = loadHistory(file);
  if (history === null) history = createEmptyHistory({ book, now });
  const record = normalizeRecord(input, { existingRecords: history.records, now });
  history.records.push(record);
  writeHistory(file, history);
  return record;
}

export function markReference(file, reviewId, reason, {
  now = new Date().toISOString(),
} = {}) {
  const history = loadHistory(file);
  if (history === null) fail(`history file not found: ${file}`);
  const record = history.records.find((candidate) => candidate.review_id === reviewId);
  if (!record) fail(`review_id "${reviewId}" was not found in the history`);
  requireString(reason, 'reason');
  const existing = history.reference_chapters.find((item) => item.review_id === reviewId);
  const reference = {
    review_id: record.review_id,
    chapter: record.chapter,
    chapter_version: record.chapter_version,
    reason: reason.trim(),
    designated_at: now,
  };
  if (existing) Object.assign(existing, reference);
  else history.reference_chapters.push(reference);
  writeHistory(file, history);
  return reference;
}

export function listRecords(file) {
  const history = loadHistory(file);
  if (history === null) fail(`history file not found: ${file}`);
  return history.records;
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

function parseFlags(tokens) {
  const flags = {};
  const positional = [];
  const valueFlags = new Set(['file', 'book', 'input', 'review-id', 'reason']);
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      if (key === 'force') {
        flags[key] = true;
        continue;
      }
      if (!valueFlags.has(key)) fail(`unknown option: --${key}`);
      if (index + 1 >= tokens.length) fail(`option --${key} needs a value`);
      flags[key] = tokens[index + 1];
      index += 1;
    } else {
      positional.push(token);
    }
  }
  return { flags, positional };
}

function usage() {
  return [
    'Usage:',
    '  node scripts/history.mjs init --file <evaluation_history.json> [--book "<title>"] [--force]',
    '  node scripts/history.mjs append --file <evaluation_history.json> --input <record.json|-> [--book "<title>"]',
    '  node scripts/history.mjs list --file <evaluation_history.json>',
    '  node scripts/history.mjs reference --file <evaluation_history.json> --review-id <id> --reason "<why>"',
    '',
    'The history file belongs in the author workspace. The skill never stores',
    'manuscript text in it, and appending never edits an existing record.',
  ].join('\n');
}

async function main(argv) {
  const [command, ...rest] = argv.slice(2);
  if (!command || command === '--help' || command === '-h') {
    process.stdout.write(`${usage()}\n`);
    return;
  }
  const allowedByCommand = {
    init: new Set(['file', 'book', 'force']),
    append: new Set(['file', 'input', 'book']),
    list: new Set(['file']),
    reference: new Set(['file', 'review-id', 'reason']),
  };
  if (!Object.hasOwn(allowedByCommand, command)) fail(`unknown command "${command}"`);
  const { flags, positional } = parseFlags(rest);
  if (positional.length > 0) fail(`unexpected positional argument: ${positional[0]}`);
  for (const key of Object.keys(flags)) {
    if (!allowedByCommand[command].has(key)) fail(`option --${key} is not valid for "${command}"`);
  }
  const file = flags.file;
  if (!file) fail('--file is required');

  if (command === 'init') {
    const history = initHistory(file, { book: flags.book ?? '', force: flags.force === true });
    process.stdout.write(`Initialized ${path.resolve(file)} (${history.records.length} records)\n`);
    return;
  }

  if (command === 'append') {
    if (!flags.input) fail('--input is required');
    const text = (flags.input === '-' ? await readStdin() : fs.readFileSync(flags.input, 'utf8'))
      .replace(/^\uFEFF/, '');
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      throw new Error(`review record is not valid JSON: ${error.message}`);
    }
    const record = appendReview(file, parsed, { book: flags.book ?? '' });
    process.stdout.write(`${JSON.stringify(record, null, 2)}\n`);
    return;
  }

  if (command === 'list') {
    const records = listRecords(file);
    if (records.length === 0) {
      process.stdout.write('No reviews recorded.\n');
      return;
    }
    for (const record of records) {
      process.stdout.write(
        `${record.review_id}  ${record.reviewed_at}  ${record.chapter} [${record.chapter_version}]  `
        + `${record.total}/100 ${record.grade}  ${record.report_mode}${record.is_rereview ? '  re-review' : ''}\n`,
      );
    }
    return;
  }

  if (command === 'reference') {
    if (!flags['review-id']) fail('--review-id is required');
    if (!flags.reason) fail('--reason is required');
    const reference = markReference(file, flags['review-id'], flags.reason);
    process.stdout.write(`${JSON.stringify(reference, null, 2)}\n`);
    return;
  }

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
    process.stderr.write(`novelcritic history: ${error.message}\n`);
    process.exitCode = 1;
  });
}
