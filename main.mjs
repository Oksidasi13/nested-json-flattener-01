// Nested JSON flattener to dotted CSV, built for least CPU time.
//
// One JSON.parse (the input is escape-heavy, so the C++ parser beats a
// hand scanner), then one recursive walk per row that interns each
// dotted column name in a Map and records the row's cells as flat
// [columnIndex, csvEscapedCell] pairs. Columns are sorted once in JS
// default string order; each row is then emitted either by sorting its
// pairs into header order and filling the gaps with comma runs (sparse
// rows, the common case) or through a reused dense array (dense rows).
// Kept as .mjs behind a one-line main.ts shim: Node's type stripping
// for .ts costs measurable startup CPU on every run.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
let file;
for (const f of readdirSync(inDir)) if (f.endsWith('.in')) file = f;
const rows = JSON.parse(readFileSync(inDir + '/' + file, 'utf8'));

const NEEDS_QUOTE = /[",\n\r]/;
function escapeCell(s) {
  return NEEDS_QUOTE.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
}

const colIndex = new Map();
const colNames = [];
const pairRows = new Array(rows.length);
let totalPairs = 0;

function walk(obj, prefix, pairs) {
  for (const k in obj) {
    const v = obj[k];
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      walk(v, prefix + k + '.', pairs);
    } else {
      const name = prefix + k;
      let idx = colIndex.get(name);
      if (idx === undefined) {
        idx = colNames.length;
        colIndex.set(name, idx);
        colNames.push(name);
      }
      pairs.push(
        idx,
        v === null ? '' :
        typeof v === 'string' ? escapeCell(v) :
        Array.isArray(v) ? escapeCell(JSON.stringify(v)) :
        String(v),
      );
    }
  }
}

for (let r = 0; r < rows.length; r++) {
  const pairs = [];
  walk(rows[r], '', pairs);
  pairRows[r] = pairs;
  totalPairs += pairs.length / 2;
}

const nCols = colNames.length;
const order = colNames.map((_, i) => i);
order.sort((a, b) => (colNames[a] < colNames[b] ? -1 : 1));
const pos = new Int32Array(nCols);
for (let j = 0; j < nCols; j++) pos[order[j]] = j;

const lines = new Array(rows.length + 1);
lines[0] = order.map((i) => escapeCell(colNames[i])).join(',');

if (rows.length > 0 && totalPairs * 2 > nCols * rows.length) {
  // Dense: fill a reused array in header order and join it.
  const parts = new Array(nCols).fill('');
  for (let r = 0; r < rows.length; r++) {
    const p = pairRows[r];
    for (let i = 0; i < p.length; i += 2) parts[pos[p[i]]] = p[i + 1];
    lines[r + 1] = parts.join(',');
    for (let i = 0; i < p.length; i += 2) parts[pos[p[i]]] = '';
  }
} else {
  // Sparse: sort each row's pairs into header order, comma-fill gaps.
  for (let r = 0; r < rows.length; r++) {
    const p = pairRows[r];
    if (p.length === 0) {
      lines[r + 1] = ','.repeat(Math.max(0, nCols - 1));
      continue;
    }
    const ent = [];
    for (let i = 0; i < p.length; i += 2) ent.push([pos[p[i]], p[i + 1]]);
    ent.sort((a, b) => a[0] - b[0]);
    let line = '';
    let prev = -1;
    for (const [j, v] of ent) {
      line += ','.repeat(j - prev - 1) + (prev < 0 ? '' : ',') + v;
      prev = j;
    }
    lines[r + 1] = line + ','.repeat(nCols - 1 - prev);
  }
}

writeFileSync(outDir + '/' + file.slice(0, -3) + '.out', lines.join('\n') + '\n');
