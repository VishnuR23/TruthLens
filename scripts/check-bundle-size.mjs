/**
 * Enforces the two bundle budgets from docs/ARCHITECTURE.md.
 *
 * There are two because there have to be. Chrome Web Store rejects MV3 extensions that fetch
 * ONNX or WASM at runtime as remotely hosted code, so model weights ship inside the package
 * (ADR-002) and a single "bundle size" number would have to be either uselessly large or
 * impossible to meet. Code and payload are therefore measured separately.
 *
 * Source maps are excluded from both: they are shipped for reviewability, not executed.
 */
import { gzipSync } from 'node:zlib';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const DIST = 'apps/extension/dist';

const BUDGETS = {
  /** Executable code and styles, gzipped, as served. */
  codeGzipBytes: 2 * 1024 * 1024,
  /** Everything a user downloads from the store, including bundled model weights. */
  packageBytes: 50 * 1024 * 1024,
};

const CODE_EXTENSIONS = new Set(['.js', '.mjs', '.css', '.html', '.json']);

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

const mib = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MiB`;

let files;
try {
  files = walk(DIST);
} catch {
  console.error(`No build at ${DIST}. Run \`pnpm build\` first.`);
  process.exit(1);
}

const shipped = files.filter((file) => !file.endsWith('.map'));

let codeGzip = 0;
let packageBytes = 0;
const rows = [];

for (const file of shipped) {
  const bytes = statSync(file).size;
  packageBytes += bytes;
  if (CODE_EXTENSIONS.has(extname(file))) {
    const gzipped = gzipSync(readFileSync(file)).byteLength;
    codeGzip += gzipped;
    rows.push({ file: relative(DIST, file), bytes, gzipped });
  }
}

rows.sort((a, b) => b.gzipped - a.gzipped);
for (const row of rows.slice(0, 10)) {
  console.log(
    `  ${row.file.padEnd(44)} ${String(row.bytes).padStart(9)} B  ${String(row.gzipped).padStart(8)} B gz`
  );
}

const checks = [
  ['code + styles, gzipped', codeGzip, BUDGETS.codeGzipBytes],
  ['total store package', packageBytes, BUDGETS.packageBytes],
];

let failed = false;
console.log('');
for (const [label, actual, budget] of checks) {
  const ok = actual <= budget;
  failed ||= !ok;
  const share = ((actual / budget) * 100).toFixed(1);
  console.log(
    `  ${ok ? 'PASS' : 'FAIL'}  ${label.padEnd(24)} ${mib(actual)} / ${mib(budget)} (${share}%)`
  );
}

process.exit(failed ? 1 : 0);
