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
