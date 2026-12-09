import { readdir, readFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const localeDir = join(root, 'i18n/locales');
const sourceDirs = [
  'components',
  'pages',
  'composables',
  'utils',
  'layouts',
  'plugins',
  'middleware'
];
const sourceFiles = ['app.vue', 'error.vue'];
const extensions = new Set(['.vue', '.ts', '.js']);
const BASE = 'en';

const call = /(?<![\w.$])\$?t[ce]?\(\s*(['"])((?:\\.|(?!\1).)+?)\1/g;

async function walk(directory) {
  const files = [];
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch {
    return files;
  }
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(path)));
    else if (extensions.has(extname(path))) files.push(path);
  }
  return files;
}

async function usedKeys() {
  const files = (await Promise.all(sourceDirs.map((d) => walk(join(root, d))))).flat();
  files.push(...sourceFiles.map((f) => join(root, f)));
  const keys = new Map();
  for (const file of files) {
    let text;
    try {
      text = await readFile(file, 'utf8');
    } catch {
      continue;
    }
    for (const match of text.matchAll(call)) {
      const key = match[2].replace(/\\(['"\\])/g, '$1');
      if (!keys.has(key)) keys.set(key, file.slice(root.length + 1));
    }
  }
  return keys;
}

function duplicates(text) {
  const seen = new Map();
  for (const match of text.matchAll(/^ {2}"((?:\\.|[^"\\])*)":/gm)) {
    seen.set(match[1], (seen.get(match[1]) ?? 0) + 1);
  }
  return [...seen].filter(([, count]) => count > 1).map(([key]) => JSON.parse(`"${key}"`));
}

const placeholders = (value) =>
  [...new Set([...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort().join(',');
const segments = (value) => value.split('|').length;

const locales = (await readdir(localeDir))
  .filter((f) => f.endsWith('.json'))
  .map((f) => f.slice(0, -5));
const messages = {};
const problems = [];

for (const locale of locales) {
  const text = await readFile(join(localeDir, `${locale}.json`), 'utf8');
  messages[locale] = JSON.parse(text);
  for (const key of duplicates(text)) problems.push(`${locale}: duplicate key "${key}"`);
}

const base = messages[BASE];
for (const [key, file] of await usedKeys()) {
  if (!(key in base)) problems.push(`${BASE}: missing "${key}" (used in ${file})`);
}

for (const locale of locales.filter((l) => l !== BASE)) {
  for (const [key, english] of Object.entries(base)) {
    const value = messages[locale][key];
    if (typeof value !== 'string' || value === '') {
      problems.push(`${locale}: missing "${key}"`);
      continue;
    }
    if (placeholders(value) !== placeholders(english)) {
      problems.push(`${locale}: placeholders differ in "${key}"`);
    }
    if (segments(value) !== segments(english)) {
      problems.push(`${locale}: plural forms differ in "${key}"`);
    }
  }
}

if (problems.length) {
  const counts = {};
  for (const line of problems) {
    const locale = line.slice(0, line.indexOf(':'));
    counts[locale] = (counts[locale] ?? 0) + 1;
  }
  console.error(problems.join('\n'));
  console.error(
    `\n${problems.length} translation problems: ${Object.entries(counts)
      .map(([l, c]) => `${l} ${c}`)
      .join(', ')}`
  );
  process.exit(1);
}

console.log(
  `Translations complete: ${Object.keys(base).length} keys in ${locales.length} locales.`
);
