#!/usr/bin/env node
/**
 * Offline structural checks for the NovelCritic skill package.
 * No network access and no third-party dependencies are required.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CALIBRATION_TARGETS, DIMENSIONS, RUBRIC } from './score.mjs';

const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const REQUIRED_FILES = [
  'SKILL.md',
  'README.md',
  'LICENSE',
  'CHANGELOG.md',
  'REFERENCE_RESEARCH.md',
  'rubric.json',
  'package.json',
  'package-lock.json',
  'references/scoring-rubric.md',
  'references/evaluation-procedure.md',
  'references/calibration.md',
  'references/continuity-check.md',
  'references/output-template.md',
  'references/modes.md',
  'examples/sample-chapter.md',
  'examples/sample-review.md',
  'examples/sample-standard-review.md',
  'examples/sample-calibration.md',
  'tests/consistency-test.md',
  'tests/quality-ladder-test.md',
  'tests/version-comparison-test.md',
  'tests/blind-review-test.md',
  'tests/regression-test.md',
  'tests/unit.test.mjs',
  'tests/fixtures/README.md',
  'tests/fixtures/quality-strong.md',
  'tests/fixtures/quality-mixed.md',
  'tests/fixtures/quality-weak.md',
  'tests/fixtures/revision-v1.md',
  'tests/fixtures/revision-v2.md',
  'tests/fixtures/version-pair-blind.md',
  'tests/fixtures/blind-chapter.md',
  'tests/fixtures/continuity-canon.md',
  'tests/fixtures/continuity-chapter.md',
  'tests/results/README.md',
  'evals/evals.json',
  'scripts/score.mjs',
  'scripts/calibration.mjs',
  'scripts/history.mjs',
  'scripts/verify-quotes.mjs',
  'scripts/install-skill.mjs',
  'scripts/validate-skill.mjs',
];

const REPORT_SECTIONS = [
  /^##\s+1\.\s+基本信息/m,
  /^##\s+2\.\s+综合评分/m,
  /^##\s+3\.\s+六维度详细评价/m,
  /^##\s+4\.\s+最成功的三个地方/m,
  /^##\s+5\.\s+最值得注意的三个问题/m,
  /^##\s+6\.\s+整卷贡献/m,
  /^##\s+7\.\s+修改优先级/m,
  /^##\s+8\.\s+最终结论/m,
  /^##\s+9\.\s+评审置信度/m,
];

function read(file) {
  return fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
}

function parseFrontmatter(content) {
  const normalized = content.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) return null;
  const end = normalized.indexOf('\n---\n', 4);
  if (end === -1) return null;
  const yaml = normalized.slice(4, end);
  const body = normalized.slice(end + 5);
  const top = {};
  for (const line of yaml.split('\n')) {
    if (/^\s/.test(line) || line.trim() === '') continue;
    const match = line.match(/^([A-Za-z0-9_-]+):(?:\s*(.*))?$/);
    if (match) top[match[1]] = (match[2] ?? '').trim();
  }
  return { yaml, body, top };
}

function estimateTokens(text) {
  const cjk = (text.match(/[\u3400-\u9fff]/g) ?? []).length;
  const withoutCjk = text.replace(/[\u3400-\u9fff]/g, ' ');
  const latinWords = withoutCjk.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) ?? [];
  const punctuation = (withoutCjk.match(/[.,;:!?()[\]{}"'`~|/\\<>+=*_%$#@&^]/g) ?? []).length;
  return cjk + Math.ceil(latinWords.length * 1.33) + Math.ceil(punctuation / 4);
}

function parseDimensionTable(content) {
  const lines = content.split(/\r?\n/);
  const result = new Map();
  for (const dimension of DIMENSIONS) {
    const line = lines.find((candidate) => (
      candidate.trim().startsWith('|') && candidate.includes(`\`${dimension.key}\``)
    ));
    if (!line) {
      result.set(dimension.key, { found: false, max: null });
      continue;
    }
    const cells = line.split('|').map((cell) => cell.trim()).filter((cell) => cell !== '');
    const maxCell = (cells.at(-1) ?? '').replaceAll('*', '').replace(/\s+/g, '');
    const max = Number(maxCell);
    result.set(dimension.key, { found: true, max: Number.isFinite(max) ? max : null });
  }
  return result;
}

function walk(directory, suffix) {
  const files = [];
  if (!fs.existsSync(directory)) return files;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(full, suffix));
    else if (entry.name.endsWith(suffix)) files.push(full);
  }
  return files;
}

/**
 * Validate the package. Returns errors and warnings; it never mutates files.
 */
export function validateSkill(root = PACKAGE_ROOT) {
  const errors = [];
  const warnings = [];
  const resolvedRoot = path.resolve(root);
  const error = (message) => errors.push(message);
  const warn = (message) => warnings.push(message);

  if (!fs.existsSync(resolvedRoot)) {
    return { ok: false, errors: [`package directory not found: ${resolvedRoot}`], warnings, stats: {} };
  }

  for (const relative of REQUIRED_FILES) {
    const file = path.join(resolvedRoot, relative);
    if (!fs.existsSync(file)) error(`missing required file: ${relative}`);
    else if (relative !== 'LICENSE' && read(file).trim() === '') error(`file is empty: ${relative}`);
  }

  const skillFile = path.join(resolvedRoot, 'SKILL.md');
  if (fs.existsSync(skillFile)) {
    const skill = read(skillFile);
    const parsed = parseFrontmatter(skill);
    if (!parsed) {
      error('SKILL.md must start with YAML frontmatter and a closing --- line');
    } else {
      const { top, yaml, body } = parsed;
      const name = top.name ?? '';
      const description = top.description ?? '';
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) || name.length > 64) {
        error('SKILL.md name must be kebab-case, lowercase, and at most 64 characters');
      }
      if (name !== path.basename(resolvedRoot).toLowerCase()) {
        warn(`skill name "${name}" does not match the package directory in a case-insensitive comparison`);
      }
      if (description.length < 1 || description.length > 1024) {
        error('SKILL.md description must be 1-1024 characters');
      }
      if (description.includes(': ')) {
        warn('unquoted ": " in description may break YAML parsing in some clients');
      }
      if (name !== '' && description.length > 500) {
        warn('description exceeds 500 characters and may be truncated in DSH catalogs');
      }
      if (!top.license) error('SKILL.md frontmatter should declare license: MIT');
      if (!top.compatibility) error('SKILL.md frontmatter should declare compatibility');
      if ((top.compatibility ?? '').length > 500) error('compatibility must be at most 500 characters');
      if (!/^metadata:\s*$/m.test(yaml)) warn('SKILL.md frontmatter has no metadata block');
      if (!/^\s+version:\s*["']?0\.2\.1["']?\s*$/m.test(yaml)) {
        warn('SKILL.md metadata.version is not 0.2.1');
      }

      const tokenEstimate = estimateTokens(body);
      const lineCount = body.split(/\r?\n/).length;
      const tokensLimit = 5000;
      if (tokenEstimate > tokensLimit) {
        warn(`SKILL.md body is approximately ${tokenEstimate} tokens, above the ${tokensLimit}-token recommendation`);
      }
      if (lineCount > 500) warn(`SKILL.md body has ${lineCount} lines; under 500 lines is recommended`);

      for (const reference of new Set(body.match(/\b(?:references|examples|tests|scripts)\/[A-Za-z0-9._/-]+/g) ?? [])) {
        if (!fs.existsSync(path.join(resolvedRoot, reference))) {
          error(`SKILL.md references a missing file: ${reference}`);
        }
      }

      const skillWeights = parseDimensionTable(body);
      const rubricFile = path.join(resolvedRoot, 'references', 'scoring-rubric.md');
      const rubricWeights = fs.existsSync(rubricFile) ? parseDimensionTable(read(rubricFile)) : new Map();
      for (const dimension of DIMENSIONS) {
        const skillEntry = skillWeights.get(dimension.key);
        if (!skillEntry?.found) error(`SKILL.md weight table is missing dimension ${dimension.key}`);
        else if (skillEntry.max !== dimension.max) {
          error(`SKILL.md gives ${dimension.key} max ${skillEntry.max}, rubric.json says ${dimension.max}`);
        }
        const rubricEntry = rubricWeights.get(dimension.key);
        if (!rubricEntry?.found) {
          error(`references/scoring-rubric.md weight table is missing dimension ${dimension.key}`);
        } else if (rubricEntry.max !== dimension.max) {
          error(
            `references/scoring-rubric.md gives ${dimension.key} max ${rubricEntry.max}, rubric.json says ${dimension.max}`,
          );
        }
      }
    }
  }

  for (const [label, relative] of [
    ['sample-review.md', 'examples/sample-review.md'],
    ['sample-standard-review.md', 'examples/sample-standard-review.md'],
  ]) {
    const file = path.join(resolvedRoot, relative);
    if (!fs.existsSync(file)) continue;
    const content = read(file);
    for (const pattern of REPORT_SECTIONS) {
      if (!pattern.test(content)) error(`${label} is missing a required report section matching ${pattern}`);
    }
  }

  const jsonFiles = [
    'rubric.json',
    'package.json',
    'evals/evals.json',
  ];
  for (const relative of jsonFiles) {
    const file = path.join(resolvedRoot, relative);
    if (!fs.existsSync(file)) continue;
    try {
      JSON.parse(read(file));
    } catch (error) {
      errors.push(`${relative} is not valid JSON: ${error.message}`);
    }
  }

  const declaredDependencies = new Set();
  const packageFile = path.join(resolvedRoot, 'package.json');
  if (fs.existsSync(packageFile)) {
    try {
      const packageJson = JSON.parse(read(packageFile));
      for (const dependency of Object.keys(packageJson.dependencies ?? {})) {
        declaredDependencies.add(dependency);
      }
    } catch {
      // Already reported by the JSON check.
    }
  }

  const scriptsDirectory = path.join(resolvedRoot, 'scripts');
  for (const file of walk(scriptsDirectory, '.mjs')) {
    const content = read(file);
    const specifiers = [
      ...[...content.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map((match) => match[1]),
      ...[...content.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)].map((match) => match[1]),
    ];
    for (const specifier of specifiers) {
      if (specifier.startsWith('node:') || specifier.startsWith('.')) continue;
      const packageName = specifier.startsWith('@')
        ? specifier.split('/').slice(0, 2).join('/')
        : specifier.split('/')[0];
      if (!declaredDependencies.has(packageName)) {
        error(`${path.relative(resolvedRoot, file)} imports an undeclared dependency: ${specifier}`);
      }
    }
  }

  if (!fs.existsSync(path.join(resolvedRoot, 'LICENSE')) || !/MIT License/i.test(read(path.join(resolvedRoot, 'LICENSE')))) {
    error('LICENSE must contain the MIT License text');
  }

  const evalsFile = path.join(resolvedRoot, 'evals', 'evals.json');
  if (fs.existsSync(evalsFile)) {
    try {
      const evals = JSON.parse(read(evalsFile));
      if (evals.skill_name !== 'novelcritic') error('evals/evals.json skill_name must be "novelcritic"');
      if (!Array.isArray(evals.evals) || evals.evals.length < 4) {
        error('evals/evals.json must contain at least four eval cases');
      }
    } catch {
      // Already reported.
    }
  }

  if (DIMENSIONS.reduce((sum, dimension) => sum + dimension.max, 0) !== 100) {
    error('rubric.json dimension maxima must total 100');
  }
  if (CALIBRATION_TARGETS.repeat_total_range !== 3 || CALIBRATION_TARGETS.repeat_dimension_range !== 2) {
    warn('repeat-review calibration targets differ from the documented 3-point / 2-point targets');
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: {
      root: resolvedRoot,
      skill: 'novelcritic',
      version: RUBRIC.version,
      requiredFiles: REQUIRED_FILES.length,
    },
  };
}

function main() {
  const root = process.argv[2] ? path.resolve(process.argv[2]) : PACKAGE_ROOT;
  const report = validateSkill(root);
  process.stdout.write('NovelCritic structural validation\n');
  for (const warning of report.warnings) process.stdout.write(`WARN  ${warning}\n`);
  for (const error of report.errors) process.stdout.write(`ERROR ${error}\n`);
  process.stdout.write(
    `${report.ok ? 'PASS' : 'FAIL'}  ${report.stats.requiredFiles ?? 0} required files checked, `
    + `${report.errors.length} error(s), ${report.warnings.length} warning(s)\n`,
  );
  if (!report.ok) process.exitCode = 1;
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

if (isMain) main();
