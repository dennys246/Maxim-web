#!/usr/bin/env node
// Keep AGENTS.md the only instruction file, whole and true, for every coding agent.
//
//   node scripts/check-agent-docs.mjs
//
// Fails when:
//   1. another tool's instruction file exists (a second one drifts, and Claude Code
//      stops reading AGENTS.md as soon as a CLAUDE.md is present);
//   2. AGENTS.md is too big (some tools cut long files without saying so);
//   3. its last line is not the end marker, or the marker appears anywhere else;
//   4. it uses an @import, which some tools show as plain text;
//   5. a relative link, or a script it tells you to run, does not exist;
//   6. .gemini/settings.json does not point Gemini CLI at AGENTS.md.
//
// No dependencies, so CI needs no install; needs git.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MAX_BYTES = 16_384;
const END_MARKER = 'End of AGENTS.md';

const FORBIDDEN_NAMES = new Set([
	'AGENT.md',
	'AGENTS.override.md',
	'CLAUDE.md',
	'CLAUDE.local.md',
	'GEMINI.md',
	'copilot-instructions.md',
	'.cursorrules',
	'.windsurfrules',
	'.clinerules',
	'.rules',
]);
const FORBIDDEN_DIRS =
	/(^|\/)(\.agents?\/rules|\.claude\/rules|\.clinerules|\.cursor\/rules|\.windsurf\/rules|\.github\/instructions)\//;

const problems = [];
const read = (path) => readFileSync(join(ROOT, path), 'utf8');

// Tracked and new files, never ignored ones, that exist on disk.
const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
	cwd: ROOT,
	encoding: 'utf8',
})
	.split('\0')
	.filter((path) => path && existsSync(join(ROOT, path)));

for (const path of files) {
	if (path.endsWith('/AGENTS.md') || FORBIDDEN_NAMES.has(basename(path)) || FORBIDDEN_DIRS.test(path)) {
		problems.push(`${path}: AGENTS.md at the root is the only instruction file`);
	}
}

const text = existsSync(join(ROOT, 'AGENTS.md')) ? read('AGENTS.md') : '';
const size = Buffer.byteLength(text);
if (size >= MAX_BYTES) problems.push(`AGENTS.md: ${size} bytes, must stay under ${MAX_BYTES}`);
if (text.trimEnd().split('\n').at(-1) !== END_MARKER || text.split(END_MARKER).length !== 2) {
	problems.push(`AGENTS.md: must end with "${END_MARKER}", and say it only there`);
}

const stripCode = (markdown) => markdown.replace(/^```.*?^```/gms, '').replace(/`[^`\n]+`/g, '');
if (/^\s*@\S/m.test(stripCode(text))) problems.push('AGENTS.md: no @imports');

for (const doc of ['AGENTS.md', 'README.md']) {
	if (!files.includes(doc)) {
		problems.push(`${doc}: missing`);
		continue;
	}
	for (const [, target] of stripCode(read(doc)).matchAll(/\]\(([^)\s]+)\)/g)) {
		if (/^([a-z]+:|#)/.test(target)) continue;
		if (!existsSync(join(ROOT, target.split('#')[0]))) problems.push(`${doc}: dead link ${target}`);
	}
}

for (const [path] of text.matchAll(/\bscripts\/[\w.-]+\.mjs\b/g)) {
	if (!existsSync(join(ROOT, path))) problems.push(`AGENTS.md: names ${path}, which does not exist`);
}
const { scripts } = JSON.parse(read('package.json'));
for (const [, name] of text.matchAll(/\bpnpm ([a-z][\w:-]*)/g)) {
	if (name !== 'install' && !scripts[name]) problems.push(`AGENTS.md: names "pnpm ${name}", which package.json lacks`);
}

const gemini = existsSync(join(ROOT, '.gemini/settings.json')) ? JSON.parse(read('.gemini/settings.json')) : {};
if (String(gemini.context?.fileName) !== 'AGENTS.md') {
	problems.push('.gemini/settings.json: context.fileName must be AGENTS.md');
}

for (const problem of problems) console.error(`check-agent-docs: ${problem}`);
if (problems.length) process.exit(1);
console.log(`check-agent-docs: OK, AGENTS.md is ${size} of ${MAX_BYTES} bytes`);
