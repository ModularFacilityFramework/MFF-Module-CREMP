# coreApi

`coreApi` is the entire surface area this module has onto MFF-core. A module's `backend/index.js` and `frontend/index.js` each export a `register(coreApi)` function — mff-core's auto-loader calls it once at startup and hands in the object described below. A module never imports anything from an mff-core checkout directly (blocked outright by this repo's `.eslintrc.json`); if something you need isn't here, that's a gap to raise, not a reason to reach into a sibling checkout's files.

## Backend `coreApi`

Passed to `register(coreApi)` in `backend/index.js`.

```js
{
  authenticateToken,                  // Express middleware - requires a valid Bearer token, sets req.user = {id, username, roles}
  authenticateTokenFromHeaderOrQuery, // same, also accepts ?token= (only for <img>/<a> style requests that can't send a header)
  checkRole,                          // checkRole(['administrator', ...]) -> Express middleware, run AFTER authenticateToken
  pool,                               // the real mariadb pool - same object core's own routes use (bigIntAsNumber/insertIdAsNumber already set)
  apiBasePath,                        // e.g. '/api' - convenience, matches config.apiBasePath below
  config: {
    apiBasePath,
    appName,
    bannerTitle,
    superuserRole,                    // the role name that bypasses checkRole (see checkRole below) - empty string if disabled
    nodeEnv
  }
}
```

Deliberately **not** included: `jwtAccessSecret`, `jwtRefreshSecret`, or any other secret. A module authenticates users only via `authenticateToken`/`checkRole` — it never has a legitimate reason to verify or issue a token itself, so those never get handed out.

`register()` must return:

```js
{ router, moduleId, label, version }
```

`moduleId` must exactly match `module.manifest.json`'s `id` — the loader throws if it doesn't. `router` is a plain Express router; it gets mounted at `${apiBasePath}${manifest.mountPath}`.

## Frontend `coreApi`

Passed to `register(coreApi)` in `frontend/index.js`.

```js
{
  api, apiGet, apiPost, apiPut, apiDelete,  // the shared axios instance + verb helpers (auth header, token refresh already wired in)
  buildFileUrl, buildPublicAssetUrl,        // URL builders for private/public uploaded files
  useAuth,                                  // hook - call as coreApi.useAuth() from within your OWN component, not here
  useRoles,                                 // hook - call as coreApi.useRoles(userData) from within your OWN component
  registerDashboardTab,                     // (moduleId, {key, label, component}) - embeds as a Dashboard tab
  registerMenuPage                          // (moduleId, {key, label, path, component}) - own standalone page + sidebar entry
}
```

**`useAuth`/`useRoles` are hooks, not pre-resolved values.** They can't be called inside `register()` itself (no component context exists yet at that point) — a component receiving `coreApi` as a prop calls `coreApi.useAuth()` / `coreApi.useRoles(userData)` itself, during its own render, same as calling any other hook. See `frontend/components/ExampleTab.js` for the pattern.

**Pick one registration call per piece of UI, not both:**
- `registerDashboardTab` — embeds as an extra tab inside the existing Dashboard tab bar. Good for something small/contextual.
- `registerMenuPage` — gets its own standalone page, reached via a button in the left-hand sidebar and its own route. Good for a module with enough of its own UI to deserve a full page.

## The one hard constraint neither side of coreApi can remove

MFF-core's frontend is an unmodified Create React App build (no module federation, no dynamic `import()`). Whatever component you register **must be physically present under `App_frontend/src`** when `npm run build` runs to end up in the compiled bundle at all — there's no way to load a module's UI at runtime that wasn't bundled in at build time. That's exactly why this module's one and only installed location is `App_frontend/src/core/<id>/` — a real `git clone` there, not a symlink from elsewhere (see `docs/install.md`) — and exactly why frontend "isolation" during development means *your own harness*, not an ambient shared build with core.
