# MFF-Module-template

Reusable starting point for an [MFF-core](../mff-core) feature module (chemicals inventory, SLURM monitoring, imaging, booking systems, etc.). Clone or copy this repo per new module, then rename it — see `docs/module-manifest.md`.

## Why this exists

MFF-core's own architecture reserves `src/core/<moduleName>/` for modules, but gives no reusable starting point and no way to develop one without an mff-core checkout physically present. This template provides both:

- A documented, versioned contract (`coreApi`, see `docs/coreApi.md`) — the *only* way a module talks to core, so this repo never needs an mff-core checkout open alongside it during development.
- A local dev harness (`dev/`) that stands in for real core, so `npm run dev` works with nothing but this repo checked out.
- A single script (`scripts/install-into-core.js`) that's the *only* sanctioned way this module's code ever reaches a real mff-core checkout — symlinked for fast dev-mode integration testing, copied for production.

## Quick start

```bash
nvm use
npm install
cp dev/.env.dev.example dev/.env.dev   # edit if your local MariaDB isn't localhost/root/no-password
npm run dev:db:setup
npm run dev
```

Backend harness on `http://localhost:4100`, frontend harness on `http://localhost:3000`. See `docs/dev-setup.md`.

## Structure

```
module.manifest.json    # id, label, version, tablePrefix, mountPath - single source of truth
backend/                 # this module's real Express router + own DB tables
frontend/                 # this module's real React components
dev/                       # local dev harness ONLY - never installed into core, see docs/dev-setup.md
scripts/install-into-core.js  # the only path from this repo into a real mff-core checkout
docs/                       # coreApi.md, module-manifest.md, dev-setup.md, install.md
```

## Renaming this into a real module

See `docs/module-manifest.md`.

## Installing into a real mff-core checkout

See `docs/install.md`.
