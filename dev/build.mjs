// Merges src/*.mjs into one unminified, human-readable lyric-ai-director-plus/client.mjs.
//
// Why: Folia imports the entry as `client.mjs?v=<fingerprint>`, whereas sibling ES
// modules carry no cache-busting query and would go stale across reloads.
// Each module is wrapped in its own IIFE scope in dependency order (`mode-catalog`,
// `audio-probe`, `import`, `director`, `panel`, etc.); dev-only evaluation code is
// replaced by a null stub in release builds.
//
// Run: node dev/build.mjs         release: dev-only modules become stubs
//      node dev/build.mjs --dev   with the 42-song evaluation tools

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'src');
const outFile = path.join(root, 'lyric-ai-director-plus', 'client.mjs');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'lyric-ai-director-plus', 'mod.json'), 'utf8'));

const DEV = process.argv.includes('--dev');
const RELEASE_STUBS = { evaluate: 'export const createEvaluator = null;' };

const IMPORT_SINGLE = /^import\s*\{([^}]+)\}\s*from\s*'\.\/([\w-]+)\.mjs';\s*$/;
const IMPORT_MULTILINE = /^import\s*\{([\s\S]*?)\}\s*from\s*'\.\/([\w-]+)\.mjs';/gm;
const varOf = (name) => `__${name.replace(/-/g, '_')}`;

const normalizeMultilineImports = (raw) => raw.replace(IMPORT_MULTILINE, (_all, specifiers, target) => {
  const flat = specifiers.replace(/\s+/g, ' ').trim();
  return `import { ${flat} } from './${target}.mjs';`;
});

const parse = (name) => {
  const rawSource = !DEV && RELEASE_STUBS[name] !== undefined
    ? RELEASE_STUBS[name]
    : fs.readFileSync(path.join(srcDir, `${name}.mjs`), 'utf8').replace(/\r\n/g, '\n');
  const source = normalizeMultilineImports(rawSource);
  const deps = [];
  const exports = [];
  const lines = source.split('\n').map((line) => {
    if (line.startsWith('/// <reference')) return null;
    const imported = IMPORT_SINGLE.exec(line);
    if (imported) {
      deps.push(imported[2]);
      return `const {${imported[1]}} = ${varOf(imported[2])};`;
    }
    if (/^import\s/.test(line)) throw new Error(`${name}.mjs: unsupported import: ${line}`);
    const exported = /^export const (\w+)/.exec(line);
    if (exported) {
      exports.push(exported[1]);
      return line.replace(/^export const/, 'const');
    }
    if (/^export\s/.test(line) && !/^export default async function activate/.test(line)) {
      throw new Error(`${name}.mjs: unsupported export: ${line}`);
    }
    return line;
  }).filter((line) => line !== null);
  return { name, deps, exports, body: lines.join('\n').trim() };
};

// Depth-first from `client` so every module appears after its dependencies.
const order = [];
const seen = new Set();
const visit = (name, trail = []) => {
  if (trail.includes(name)) throw new Error(`import cycle: ${[...trail, name].join(' -> ')}`);
  if (seen.has(name)) return;
  const mod = parse(name);
  for (const dep of mod.deps) visit(dep, [...trail, name]);
  seen.add(name);
  order.push(mod);
};
visit('client');

const devOnly = new Set(DEV ? [] : ['eval-set']);
const unused = fs.readdirSync(srcDir).filter((file) => file.endsWith('.mjs') && !seen.has(file.slice(0, -4)) && !devOnly.has(file.slice(0, -4)));
if (unused.length > 0) console.warn(`not reachable from client.mjs (left out): ${unused.join(', ')}`);

const parts = [
  `// ${manifest.name} ${manifest.version}${DEV ? ' (developer build)' : ''} — built from src/ by dev/build.mjs; edit src/, not this file.`,
  '// Source modules are kept in separate scopes below, in dependency order.',
  '',
];
for (const mod of order) {
  if (mod.name === 'client') {
    parts.push('// ---- src/client.mjs (entry)', mod.body, '');
  } else {
    parts.push(
      `// ---- src/${mod.name}.mjs`,
      `const ${varOf(mod.name)} = (() => {`,
      mod.body,
      `return { ${mod.exports.join(', ')} };`,
      '})();',
      '',
    );
  }
}
fs.writeFileSync(outFile, parts.join('\n'));
console.log(`built ${path.relative(root, outFile)}${DEV ? ' (dev)' : ''}: ${order.length} modules, ${fs.statSync(outFile).size} bytes`);
