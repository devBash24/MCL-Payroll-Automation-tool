const fs = require('fs');
const path = require('path');

const root = path.resolve('src');

function walk(dir, arr = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, arr);
    else if (/\.(tsx|ts)$/.test(e.name)) arr.push(p);
  }
  return arr;
}

function resolveImport(fromFile, spec) {
  if (!spec.startsWith('.') && !spec.startsWith('/')) return [];
  const base = path.resolve(path.dirname(fromFile), spec);
  const cand = [
    base + '.tsx',
    base + '.ts',
    base + '.jsx',
    base + '.js',
    path.join(base, 'index.tsx'),
    path.join(base, 'index.ts'),
  ];
  return cand.filter((f) => fs.existsSync(f));
}

const files = walk(root);
const referenced = new Set();
for (const f of files) {
  const c = fs.readFileSync(f, 'utf8');
  const re = /import\s+[^;]+?from\s+['\"]([^'\"]+)['\"]/g;
  let m;
  while ((m = re.exec(c))) {
    for (const r of resolveImport(f, m[1])) referenced.add(path.resolve(r));
  }
  const re2 = /import\(\s*['\"]([^'\"]+)['\"]\s*\)/g;
  while ((m = re2.exec(c))) {
    for (const r of resolveImport(f, m[1])) referenced.add(path.resolve(r));
  }
}

function listUnder(d) {
  const out = [];
  if (fs.existsSync(d)) walk(d, out);
  return out;
}

const compDir = path.join(root, 'components');
const viewDir = path.join(root, 'views');
const candidates = [...listUnder(compDir)];

const unused = candidates.filter((f) => !referenced.has(path.resolve(f)));

console.log(JSON.stringify({ count: unused.length, unused }, null, 2));

