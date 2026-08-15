# Installing into a real mff-core checkout

`scripts/install-into-core.js` is the **only** sanctioned way this repo's code reaches an mff-core checkout. One-directional — it writes into the target checkout, never back into this repo. Never manually copy files into one yourself.

```bash
node scripts/install-into-core.js --core=<path to mff-core checkout> --mode=dev|prod [--force]
```

## `--mode=dev` — integration testing against a real checkout

**Backend**: symlinks `backend/` and `module.manifest.json` into `<core>/App_backend/src/core/<id>/`. Edits made here show up immediately, no re-run needed — Node's `require()` follows symlinks with no caveats.

**Frontend**: always **copies**, even in dev mode — confirmed by actually building mff-core's real `App_frontend` against a symlinked module: CRA's babel-loader only transforms files inside its own `src/`, and a symlinked-in JSX file resolving outside that boundary fails to parse regardless of what it contains (`ModuleScopePlugin`, a separate/narrower check, does allow the import — this is specifically a babel-loader `include` scoping issue). So after editing anything under `frontend/`, **re-run this script again** to pick the change up. There's no way around that without ejecting CRA — flagged here rather than hidden.

Use `--mode=dev` once a feature is ready to test against real core data (real `setup_users`, real auth, the real sidebar/Dashboard chrome) — the dev harness (`docs/dev-setup.md`) can't give you that.

## `--mode=prod` — the real deploy

**Copies** the same files instead (excludes `dev/`, `node_modules/`, `.git/`, `docs/`). Copy, not symlink, for production specifically: a symlink pointing outside the deployed directory tree is fragile for backups/ops — a tarball export of `mff-core` alone would silently miss the target, and if this repo's checkout ever moves or gets deleted, the running app breaks with no obvious cause.

## What the script does, every run

1. Refuses to overwrite an existing target that doesn't look like a previous install of *this same module* — pass `--force` to overwrite anyway.
2. Symlinks or copies, per `--mode`.
3. Appends two `.gitignore` lines to the target checkout (one per side) so the installed module folders never get tracked by mff-core's own repo — `.gitignore` can't express "ignore any directory containing a manifest file" as a pattern, so this is done explicitly, once per module, by the script.
4. Imports `backend/db/schema.sql` against the target's real database, reading `DB_HOST`/`DB_USER`/`DB_PASSWORD`/`DB_NAME` straight out of the target's own `App_backend/.env` — one shared database between core and every module, same as mff-core's own install flow.
5. Prints (never auto-applies) any npm dependency this module needs that the target's `App_backend`/`App_frontend` `package.json` doesn't already have. Add those yourself, deliberately, as a reviewed step — this script never merges a `package.json`.

## After installing

Restart the target's backend service to pick up the new module (auto-discovered — no `index.js` edit needed, see mff-core's own `App_backend/src/core/services/moduleLoader.js`). For `--mode=prod`, also rebuild the frontend (`npm run build` — CRA has no dynamic loading, the component has to be in the compiled bundle).
