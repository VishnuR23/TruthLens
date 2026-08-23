/**
 * Every lexicon must declare where it came from and under what licence.
 *
 * This is not paperwork. An Apache-2.0 extension distributed through a store cannot contain
 * MPQA (GPL), NRC EmoLex or VAD (free for research, licensed for commercial use), or LIWC
 * (proprietary), and the way a project ends up shipping one is that somebody adds a word list
 * they found without recording where it came from. CI fails rather than letting that happen
 * quietly.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../src');

const REQUIRED_SECTIONS = ['**Source.**', '**Licence.**', '**Date.**'];

/** Licences that cannot appear in an Apache-2.0 project distributed through a store. */
const FORBIDDEN = [
  {
    pattern: /\bGPL\b|\bGNU General Public/i,
    why: 'copyleft, incompatible with Apache-2.0 distribution',
  },
  {
    pattern: /non-?commercial|CC[ -]?BY[ -]?NC/i,
    why: 'non-commercial licences cannot be bundled in a store build',
  },
  { pattern: /\bproprietary\b/i, why: 'proprietary' },
];

/**
 * A provenance file naming a forbidden licence is fine when it is saying we do not use it.
 * These phrasings mark that reading.
 */
const DISCLAIMING =
  /\b(not|never|must not|cannot|absent|deliberately absent|do not use|is not used)\b/i;

const lexicons = readdirSync(SRC, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

if (lexicons.length === 0) {
  console.error('No lexicons found under packages/lexicons/src.');
  process.exit(1);
}

let failed = false;

for (const name of lexicons) {
  const dir = join(SRC, name);
  const provenance = join(dir, 'PROVENANCE.md');

  let text;
  try {
    statSync(provenance);
    text = readFileSync(provenance, 'utf8');
  } catch {
    console.error(`  FAIL  ${name}: no PROVENANCE.md`);
    failed = true;
    continue;
  }

  const missing = REQUIRED_SECTIONS.filter((section) => !text.includes(section));
  if (missing.length > 0) {
    console.error(`  FAIL  ${name}: PROVENANCE.md is missing ${missing.join(', ')}`);
    failed = true;
    continue;
  }

  const problems = FORBIDDEN.filter(({ pattern }) =>
    text.split('\n').some((line) => pattern.test(line) && !DISCLAIMING.test(line))
  );
  if (problems.length > 0) {
    console.error(
      `  FAIL  ${name}: PROVENANCE.md claims a licence we cannot ship — ${problems.map((p) => p.why).join('; ')}`
    );
    failed = true;
    continue;
  }

  console.log(`  ok    ${name}`);
}

if (failed) {
  console.error(
    '\nEvery lexicon needs a PROVENANCE.md stating source, licence, derivation, and date.'
  );
  process.exit(1);
}
console.log(`\n${lexicons.length} lexicons, all with provenance.`);
