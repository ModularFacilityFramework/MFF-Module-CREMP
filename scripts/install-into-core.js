#!/usr/bin/env node
// The ONLY sanctioned way this module's code reaches a real mff-core checkout.
// One-directional: template repo -> core. Never writes back into this repo.
//
// Usage:
//   node scripts/install-into-core.js --core=../mff-core --mode=dev
//   node scripts/install-into-core.js --core=../mff-core --mode=prod [--force]
//
// dev mode symlinks the BACKEND half (backend/, module.manifest.json) into
// the target checkout - edits show up immediately, no re-run needed. Node's
// require() follows symlinks with no caveats.
//
// The FRONTEND half is always COPIED, even in dev mode - confirmed by
// actually building mff-core's real App_frontend against a symlinked module:
// CRA's babel-loader only transforms files inside its own src/, and a
// symlinked-in JSX file resolving outside that boundary fails to parse
// regardless of what it contains (a separate, narrower check -
// ModuleScopePlugin - does allow the import; babel-loader's `include` does
// not). So after editing anything under frontend/, re-run this script again
// to pick the change up - there's no way around that without ejecting CRA.
//
// prod mode copies both halves (excludes dev/, node_modules/, .git/, docs/)
// - a symlink pointing outside the deployed tree is fragile for backups/ops
// anyway, so production gets ordinary files on the backend side too.
//
// Both modes import backend/db/schema.sql against the target's own database
// (reads DB_HOST/DB_USER/DB_PASSWORD/DB_NAME from the target's own
// App_backend/.env - one shared database, per mff-core's "one physical
// database" rule) using the same spawnSync argv-array pattern as mff-core's
// own App_backend/install/setup-database.js.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const TEMPLATE_ROOT = path.join(__dirname, '..');
const manifest = require(path.join(TEMPLATE_ROOT, 'module.manifest.json'));

function parseArgs(argv) {
  const args = { mode: null, core: null, force: false };
  for (const arg of argv) {
    if (arg === '--force') args.force = true;
    else if (arg.startsWith('--mode=')) args.mode = arg.slice('--mode='.length);
    else if (arg.startsWith('--core=')) args.core = arg.slice('--core='.length);
  }
  return args;
}

function fail(msg) {
  console.error(`Error: ${msg}`);
  process.exit(1);
}

function ensureEmptyOrForced(targetDir, force) {
  if (!fs.existsSync(targetDir)) return;
  const contents = fs.readdirSync(targetDir);
  const isOurs = contents.every((f) => f === 'module.manifest.json' || f === 'backend' || f === 'frontend');
  if (isOurs && !force) {
    // Already installed by this same module before - fine to overwrite without --force.
    fs.rmSync(targetDir, { recursive: true, force: true });
    return;
  }
  if (!force) {
    fail(`${targetDir} exists and doesn't look like a previous install of this module. Re-run with --force to overwrite, or remove it by hand first.`);
  }
  fs.rmSync(targetDir, { recursive: true, force: true });
}

function symlinkModule(targetDir, sourceSubdir) {
  fs.mkdirSync(targetDir, { recursive: true });
  fs.symlinkSync(path.join(TEMPLATE_ROOT, 'module.manifest.json'), path.join(targetDir, 'module.manifest.json'));
  fs.symlinkSync(path.join(TEMPLATE_ROOT, sourceSubdir), path.join(targetDir, sourceSubdir), 'dir');
}

function copyModule(targetDir, sourceSubdir) {
  fs.mkdirSync(targetDir, { recursive: true });
  fs.copyFileSync(path.join(TEMPLATE_ROOT, 'module.manifest.json'), path.join(targetDir, 'module.manifest.json'));
  fs.cpSync(path.join(TEMPLATE_ROOT, sourceSubdir), path.join(targetDir, sourceSubdir), { recursive: true });
}

function appendGitignore(corePath, backendTarget, frontendTarget) {
  const gitignorePath = path.join(corePath, '.gitignore');
  const relBackend = path.relative(corePath, backendTarget).split(path.sep).join('/');
  const relFrontend = path.relative(corePath, frontendTarget).split(path.sep).join('/');
  const marker = `# module: ${manifest.id}`;
  const existing = fs.existsSync(gitignorePath) ? fs.readFileSync(gitignorePath, 'utf8') : '';
  if (existing.includes(marker)) return; // already recorded
  fs.appendFileSync(gitignorePath, `\n${marker}\n${relBackend}/\n${relFrontend}/\n`);
  console.log(`Added ${marker} entries to mff-core's .gitignore`);
}

function reportMissingDeps(corePath) {
  const templatePkg = JSON.parse(fs.readFileSync(path.join(TEMPLATE_ROOT, 'package.json'), 'utf8'));
  const moduleDeps = templatePkg.dependencies || {};

  const backendPkgPath = path.join(corePath, 'App_backend', 'package.json');
  const frontendPkgPath = path.join(corePath, 'App_frontend', 'package.json');
  const backendDeps = fs.existsSync(backendPkgPath) ? (JSON.parse(fs.readFileSync(backendPkgPath, 'utf8')).dependencies || {}) : {};
  const frontendDeps = fs.existsSync(frontendPkgPath) ? (JSON.parse(fs.readFileSync(frontendPkgPath, 'utf8')).dependencies || {}) : {};
  const coreDeps = { ...backendDeps, ...frontendDeps };

  const missing = Object.keys(moduleDeps).filter((dep) => !coreDeps[dep]);
  if (missing.length > 0) {
    console.log('\nThis module depends on packages mff-core does not have yet - add these manually (reviewed, not auto-applied):');
    missing.forEach((dep) => console.log(`  ${dep}: ${moduleDeps[dep]}`));
  }
}

function importSchema(corePath) {
  const backendEnvPath = path.join(corePath, 'App_backend', '.env');
  if (!fs.existsSync(backendEnvPath)) {
    console.log('\nNo App_backend/.env found in the target checkout - skipping schema import. Run it yourself once the target is configured:');
    console.log(`  mysql -h $DB_HOST -u $DB_USER -p$DB_PASSWORD $DB_NAME < ${path.join(TEMPLATE_ROOT, 'backend', 'db', 'schema.sql')}`);
    return;
  }
  const env = {};
  for (const line of fs.readFileSync(backendEnvPath, 'utf8').split('\n')) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) env[m[1]] = m[2];
  }
  const { DB_HOST, DB_USER, DB_PASSWORD, DB_NAME } = env;
  if (!DB_HOST || !DB_USER || !DB_NAME) {
    console.log('\nCould not read DB_HOST/DB_USER/DB_NAME from the target App_backend/.env - skipping schema import.');
    return;
  }

  console.log(`\nImporting ${manifest.id}'s schema into ${DB_NAME}@${DB_HOST}...`);
  const schemaSql = fs.readFileSync(path.join(TEMPLATE_ROOT, 'backend', 'db', 'schema.sql'), 'utf8');
  const result = spawnSync(
    'mysql',
    ['-h', DB_HOST, '-u', DB_USER, `-p${DB_PASSWORD || ''}`, DB_NAME],
    { input: schemaSql, stdio: ['pipe', 'inherit', 'inherit'] }
  );
  if (result.status !== 0) fail('Failed to import module schema');
  console.log('Schema imported.');
}

function main() {
  const { mode, core, force } = parseArgs(process.argv.slice(2));
  if (!core) fail('--core=<path to mff-core checkout> is required');
  if (mode !== 'dev' && mode !== 'prod') fail('--mode must be "dev" or "prod"');

  const corePath = path.resolve(core);
  if (!fs.existsSync(path.join(corePath, 'App_backend')) || !fs.existsSync(path.join(corePath, 'App_frontend'))) {
    fail(`${corePath} doesn't look like an mff-core checkout (no App_backend/App_frontend)`);
  }

  const backendTarget = path.join(corePath, 'App_backend', 'src', 'core', manifest.id);
  const frontendTarget = path.join(corePath, 'App_frontend', 'src', 'core', manifest.id);

  ensureEmptyOrForced(backendTarget, force);
  ensureEmptyOrForced(frontendTarget, force);

  if (mode === 'dev') {
    // Backend: real symlink, Node follows it with no caveats.
    symlinkModule(backendTarget, 'backend');
    // Frontend: always a copy, even in dev mode - see the file header comment
    // for why a symlink breaks CRA's babel-loader.
    copyModule(frontendTarget, 'frontend');
    console.log(`Symlinked '${manifest.id}' backend into ${backendTarget}`);
    console.log(`Copied '${manifest.id}' frontend into ${frontendTarget} (re-run after editing frontend/ files - see file header comment)`);
  } else {
    copyModule(backendTarget, 'backend');
    copyModule(frontendTarget, 'frontend');
    console.log(`Copied '${manifest.id}' into ${backendTarget} and ${frontendTarget}`);
  }

  appendGitignore(corePath, backendTarget, frontendTarget);
  importSchema(corePath);
  reportMissingDeps(corePath);

  console.log(`\nDone. Restart mff-core's backend (and rebuild the frontend for --mode=prod) to pick it up.`);
}

main();
