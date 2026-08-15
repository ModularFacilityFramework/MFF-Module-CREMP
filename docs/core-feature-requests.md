# Requests for core

Capability gaps found while building against `coreApi` that need a change on
mff-core's side, not this repo's. This file only records what's being asked
for — implementing it is core's decision, not this repo's.

## Dashboard tab placement (2026-08-15)

`registerDashboardTab(moduleId, {key, label, component})` has no way for a
module to say where its tab lands in the Dashboard tab bar (e.g. "right
after the File Upload tab"). Tabs currently just append in registration
order.

**Requested addition:** an optional numeric `position` field on the same
options object, WordPress `add_menu_page($position)`-style:

```js
coreApi.registerDashboardTab(manifest.id, {
  key: manifest.id,
  label: manifest.label,
  component: () => <ExampleTab coreApi={coreApi} />,
  position: 11
});
```

- Core sorts the Dashboard tab bar ascending by `position`. Tabs with no
  `position` fall back to registration order (core's call where those land
  relative to positioned ones).
- For this to be usable, core needs to publish the position numbers its own
  built-in tabs (File Upload, etc.) use — a magic-number registry, the same
  way WordPress documents its core admin-menu positions (2, 4, 5, 10, 15,
  20, 25...) so plugin authors have gaps to target.
- Declared on the existing `registerDashboardTab()` call, not a new
  `module.manifest.json` schema — placement and tab content stay defined in
  one place. Core only learns a module's position by executing its
  `register()` call, same as it already does for key/label/component today.
- Scope: `registerDashboardTab` only. `registerMenuPage` (sidebar) wasn't
  part of this request.

This template's `frontend/index.js` already carries a placeholder
`position: 11` on its `registerDashboardTab` call — currently a no-op until
core implements this.

### Implementation notes for whoever picks this up in mff-core

This session has never opened an mff-core checkout (out of scope for this
repo — see this repo's `CLAUDE.md`), so treat the paths below as pointers to
verify, not confirmed line numbers. They come from this repo's own dev-harness
comments, which describe what they're standing in for:

- `registerDashboardTab`/`registerMenuPage` are implemented with an
  array-push pattern in mff-core's own `moduleSlots.js`
  (see `dev/src/mockCoreApi.frontend.js`'s comment on `getDashboardTabs`/
  `getMenuPages`, which re-implements that pattern for the dev harness).
  That's where the `position` field needs to start being accepted and stored
  alongside `{key, label, component}`.
- The real frontend `coreApi` object itself is assembled in
  `App_frontend/src/core/App.js` (per `dev/src/mockCoreApi.frontend.js`'s
  header comment) — `registerDashboardTab`'s exported shape lives somewhere
  in that chain.
- Wherever the Dashboard component reads `getDashboardTabs()` (or equivalent)
  to render the tab bar, insert a sort-by-`position` step (ascending, no-
  `position` tabs keep current append-at-end behavior) before rendering.
- Core's own built-in Dashboard tabs (File Upload and whatever others exist)
  need `position` numbers assigned and published somewhere modules can read
  them at development time (a doc, a constants file, whatever fits core's
  existing conventions) — otherwise there's nothing for a module to target.
- No `module.manifest.json` schema change — this is a runtime field on the
  existing `registerDashboardTab` call only.
