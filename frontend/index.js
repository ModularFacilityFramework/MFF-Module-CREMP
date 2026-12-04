// Module entry point. mff-core's auto-loader (App_frontend/src/core/moduleLoader.js)
// finds this file and calls register(coreApi) once at app startup - see
// docs/MFF-Core_module-core-api.md for the full coreApi contract. This file is the ONLY place
// this module's frontend talks to core.
//
// This module is a child of cryoem (manifest "parent", core v0.1.283): its one
// registerMenuPage entry shows as a sub-tab inside cryoEM's page and indented
// under cryoEM in the left menu (a normal menu page for a user without cryoem).
// No registerDashboardTab: core uses the menu page for a hosted module. The
// page gets no props when standalone, so components read the user from
// core's useAuth, never from props. viewer/focus flags go on registerMenuPage.
import Dashboard from './components/Dashboard';
import manifest from '../module.manifest.json';

// Layout options (core v0.1.275; an older core ignores them, so no feature test
// is needed just to register):
//   icon: one or two characters shown in the left menu (default: the first
//     letter of the label). Set it on every registration.
//   viewer: true  - for a full-screen viewer (Moorhen, CCP4i2, cryoSPARC, image
//     viewers): no page padding, and Focus mode is on for the page.
//   focus: true   - a normal page that benefits from the whole screen (Focus
//     mode: the F key, Esc to leave).
// Plain page for now; the generated CREMP screens (ScreenHost) will set viewer + focus.
// To use core's theme from JavaScript (canvas, charts) read coreApi.theme.color,
// guarded with `coreApi.theme`; in styles use var(--brand) etc. See README, Theme and layout.
const ICON = 'Cr';

export function register(coreApi) {
  coreApi.registerMenuPage(manifest.id, {
    key: manifest.id,
    label: manifest.label,
    icon: ICON,
    path: `/${manifest.id}`,
    component: () => <Dashboard coreApi={coreApi} />
  });
}
