#!/usr/bin/env node
// Shoots the marketing site's app screenshots in every language, from demo accounts on a database
// that exists only for the run. Usage:
//   node scripts/site-screenshots/run.mjs [--locales fr,ar] [--keep]
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ui = path.resolve(here, '../..');
const webservice = path.resolve(ui, '../webservice');
const website = path.resolve(ui, '../website');
const work = path.join(ui, '.pagebeam/site');

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? undefined : process.argv[i + 1];
};
const locales = (arg('locales') ?? 'en,fr,es,de,it,pt,ar').split(',');
const keep = process.argv.includes('--keep');
const image = process.env.TRAKLI_PHP_IMAGE ?? 'ghcr.io/whilesmartphp/laravel-dev:8.4';
const names = {
  network: 'trakli-site-shots',
  db: 'trakli-site-shots-db',
  api: 'trakli-site-shots-api'
};
const apiPort = Number(process.env.SITE_SHOTS_API_PORT ?? 8102);
const uiPort = Number(process.env.SITE_SHOTS_UI_PORT ?? 3102);
const uiUrl = `http://localhost:${uiPort}`;

const shots = [
  'overview',
  'transactions',
  'quick-add',
  'reports',
  'calendar',
  'flow',
  'budgets',
  'people',
  'imports',
  'space'
];

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...opts });
const quiet = (cmd, args) => {
  try {
    return execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'ignore'] }).toString();
  } catch {
    return null;
  }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function until(what, check, seconds = 120) {
  for (let i = 0; i < seconds; i++) {
    if (await check()) return;
    await sleep(1000);
  }
  throw new Error(`${what} did not come up within ${seconds}s`);
}

const reachable = (url) => () =>
  fetch(url).then(
    (r) => r.status < 500,
    () => false
  );

function teardown() {
  quiet('docker', ['rm', '-f', names.api, names.db]);
  quiet('docker', ['network', 'rm', names.network]);
}

async function startDatabase() {
  run('docker', ['network', 'create', names.network], { stdio: 'ignore' });
  run(
    'docker',
    [
      'run',
      '-d',
      '--name',
      names.db,
      '--network',
      names.network,
      '--tmpfs',
      '/var/lib/mysql',
      '-e',
      'MYSQL_ALLOW_EMPTY_PASSWORD=yes',
      '-e',
      'MYSQL_DATABASE=trakli',
      'mysql:8.0'
    ],
    { stdio: 'ignore' }
  );
  // The image's first boot runs a server without networking, so only a TCP ping means it is ready.
  await until(
    'the database',
    () =>
      quiet('docker', ['exec', names.db, 'mysqladmin', 'ping', '-h127.0.0.1', '--silent']) !== null
  );
}

async function startApi() {
  const env = {
    APP_ENV: 'local',
    APP_URL: `http://localhost:${apiPort}`,
    DB_HOST: names.db,
    DB_PORT: '3306',
    DB_DATABASE: 'trakli',
    DB_USERNAME: 'root',
    DB_PASSWORD: '',
    CACHE_STORE: 'array',
    CACHE_DRIVER: 'array',
    QUEUE_CONNECTION: 'sync',
    SESSION_DRIVER: 'array',
    BROADCAST_CONNECTION: 'log',
    BROADCAST_DRIVER: 'log',
    MAIL_MAILER: 'array',
    LOG_CHANNEL: 'stderr',
    FRONTEND_URL: uiUrl,
    CORS_ALLOWED_ORIGINS: uiUrl,
    SANCTUM_STATEFUL_DOMAINS: new URL(uiUrl).host,
    PHP_CLI_SERVER_WORKERS: '8'
  };
  run(
    'docker',
    [
      'run',
      '-d',
      '--name',
      names.api,
      '--network',
      names.network,
      '--user',
      'www-data',
      '-v',
      `${webservice}:/var/www/html`,
      '-w',
      '/var/www/html',
      '-p',
      `127.0.0.1:${apiPort}:8000`,
      ...Object.entries(env).flatMap(([k, v]) => ['-e', `${k}=${v}`]),
      image,
      'php',
      'artisan',
      'serve',
      '--host=0.0.0.0',
      '--port=8000',
      '--no-reload'
    ],
    { stdio: 'ignore' }
  );
  run('docker', ['exec', names.api, 'php', 'artisan', 'migrate', '--force', '--no-interaction']);
  await until('the API', reachable(`http://localhost:${apiPort}/api/v1/user`));
}

async function startUi() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trakli-site-shots-ui-'));
  console.log(
    `Building the ui at ${quiet('git', ['-C', ui, 'rev-parse', '--short', 'HEAD']).trim()} in ${dir}`
  );
  execFileSync('sh', ['-c', `git -C '${ui}' archive HEAD | tar -x -C '${dir}'`], {
    stdio: 'inherit'
  });
  fs.symlinkSync(path.join(ui, 'node_modules'), path.join(dir, 'node_modules'));
  const env = { ...process.env, NUXT_PUBLIC_API_BASE: `http://localhost:${apiPort}/api/v1` };
  run(path.join(dir, 'node_modules/.bin/nuxt'), ['build'], { cwd: dir, env });
  const server = spawn('node', [path.join(dir, '.output/server/index.mjs')], {
    env: { ...env, PORT: String(uiPort) },
    stdio: 'ignore'
  });
  await until('the ui', reachable(`${uiUrl}/login`));
  return () => {
    server.kill();
    fs.rmSync(dir, { recursive: true, force: true });
  };
}

function words(locale) {
  const file = path.join(webservice, `database/seeders/demo/${locale}.json`);
  const demo = locale === 'en' ? {} : JSON.parse(fs.readFileSync(file, 'utf8'));
  const say = (text) => demo[text] ?? text;
  return {
    LOCALE: locale,
    SITE_URL: uiUrl,
    WALLET: say('Main Checking'),
    QUICK_ADD: `12.50 ${say('Lunch').toLowerCase()} ${say('Trattoria Roma')} ${say('Cash').toLowerCase()}`
  };
}

function publish(locale, out) {
  const target =
    locale === 'en'
      ? path.join(website, 'public/showcase/ledger')
      : path.join(website, 'public/showcase/ledger', locale);
  fs.mkdirSync(target, { recursive: true });
  const pairs = [];
  for (const manifestFile of fs.globSync(`${out}/**/manifest.json`)) {
    const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
    for (const shot of manifest.shots) {
      if (!shots.includes(shot.name) || shot.viewport.name !== 'desktop') continue;
      pairs.push([
        path.join(path.dirname(manifestFile), shot.file),
        path.join(target, `${shot.name}.webp`)
      ]);
    }
  }
  const toWebp = `
import sys
from PIL import Image
args = sys.argv[1:]
for src, dst in zip(args[::2], args[1::2]):
    Image.open(src).convert('RGB').resize((1440, 900), Image.LANCZOS).save(dst, 'WEBP', quality=82, method=6)
`;
  run(process.env.PYTHON_BIN ?? 'python3', ['-I', '-c', toWebp, ...pairs.flat()]);
  console.log(`${locale}: ${pairs.length} screenshots in ${path.relative(ui, target)}`);
  const missing = shots.filter((n) => !pairs.some(([, dst]) => dst.endsWith(`/${n}.webp`)));
  if (missing.length) throw new Error(`${locale}: no screenshot for ${missing.join(', ')}`);
}

async function main() {
  teardown();
  process.on('SIGINT', () => {
    if (!keep) teardown();
    process.exit(130);
  });
  let stopUi = () => {};
  try {
    await startDatabase();
    await startApi();
    stopUi = await startUi();
    for (const locale of locales) {
      const out = path.join(work, locale);
      fs.rmSync(out, { recursive: true, force: true });
      run(
        path.join(ui, 'node_modules/.bin/pagebeam'),
        ['shoot', '--cwd', here, '--target', 'site', '--out', out],
        {
          env: { ...process.env, ...words(locale) }
        }
      );
      publish(locale, out);
    }
  } finally {
    stopUi();
    if (!keep) teardown();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
