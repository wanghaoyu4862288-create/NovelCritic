#!/usr/bin/env node
/**
 * Copy this skill package into an Agent Skills directory.
 * Default destination: ~/.dsh/skills/novelcritic (DeepSeek Harness user scope).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
import { REQUIRED_FILES } from './validate-skill.mjs';

function fail(message) {
  throw new Error(message);
}

function usage() {
  return [
    'Usage: node scripts/install-skill.mjs [--dest <path>] [--force]',
    '',
    'Default destination: ~/.dsh/skills/novelcritic (DSH user scope).',
    'For DSH project scope, use: --dest .dsh/skills/novelcritic',
    'For another Agent Skills-compatible client, pass that client\'s skills directory.',
    '',
    'Only files in the validated skill manifest are installed;',
    'production dependencies from package-lock.json are copied into the installed node_modules.',
  ].join('\n');
}

function isInside(parent, candidate) {
  const relative = path.relative(parent, candidate);
  return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
}

function parseArgs(argv) {
  const args = argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) return { help: true };
  let destination = null;
  let force = false;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '--force') force = true;
    else if (arg === '--dest') {
      destination = args[index + 1];
      if (!destination) fail('--dest needs a path');
      index += 1;
    } else {
      fail(`unknown option: ${arg}`);
    }
  }
  return {
    help: false,
    force,
    destination: path.resolve(destination ?? path.join(os.homedir(), '.dsh', 'skills', 'novelcritic')),
  };
}

function copyRuntimeDependencies(destination) {
  const lockFile = path.join(SOURCE_ROOT, 'package-lock.json');
  if (!fs.existsSync(lockFile)) fail('package-lock.json is missing; run npm install before installing the skill');
  const lock = JSON.parse(fs.readFileSync(lockFile, 'utf8'));
  for (const [relative, metadata] of Object.entries(lock.packages ?? {})) {
    if (!relative.startsWith('node_modules/') || metadata.dev) continue;
    const source = path.join(SOURCE_ROOT, relative);
    const target = path.join(destination, relative);
    if (!fs.existsSync(source)) {
      fail(`runtime dependency is not installed: ${relative}; run npm install before installing the skill`);
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.cpSync(source, target, { recursive: true, filter: (entry) => {
      if (fs.lstatSync(entry).isSymbolicLink()) fail('linked dependency entry');
      return !/^(?:\.env(?:\..*)?|.*\.(?:pem|sqlite|db|key))$/i.test(path.basename(entry));
    } });
  }
}

function install({ destination, force }) {
  if (!fs.existsSync(path.join(SOURCE_ROOT, 'SKILL.md'))) {
    fail(`source does not look like the NovelCritic package: ${SOURCE_ROOT}`);
  }
  if (destination === SOURCE_ROOT || isInside(destination, SOURCE_ROOT)) {
    fail('destination must not be the source directory or an ancestor of it');
  }
  if (destination === path.parse(destination).root || destination === os.homedir()) {
    fail('refusing to use a filesystem root or the home directory as the destination');
  }
  if (fs.existsSync(destination) && !force) {
    fail(`destination already exists: ${destination}\nRe-run with --force to replace the installed copy.`);
  }
  if (force && fs.existsSync(destination)) {
    fs.rmSync(destination, { recursive: true, force: true });
  }
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  // Never enumerate the checkout. It can contain live reviews and local secrets.
  for (const relative of REQUIRED_FILES) {
    let source = SOURCE_ROOT;
    for (const segment of relative.split('/')) {
      source = path.join(source, segment);
      if (fs.lstatSync(source).isSymbolicLink()) fail('linked release entry: ' + relative);
    }
    if (!fs.statSync(source).isFile()) fail('invalid release file: ' + relative);
    const target = path.join(destination, relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(source, target, fs.constants.COPYFILE_EXCL);
  }
  copyRuntimeDependencies(destination);
  const installedSkill = path.join(destination, 'SKILL.md');
  if (!fs.existsSync(installedSkill)) fail('copy finished but SKILL.md is missing from the destination');
  return destination;
}

try {
  const options = parseArgs(process.argv);
  if (options.help) {
    process.stdout.write(`${usage()}\n`);
  } else {
    const destination = install(options);
    process.stdout.write(`Installed NovelCritic to ${destination}\n`);
    process.stdout.write('If your agent already has the skill loaded, load it again or start a new session.\n');
  }
} catch (error) {
  process.stderr.write(`novelcritic install: ${error.message}\n`);
  process.exitCode = 1;
}
