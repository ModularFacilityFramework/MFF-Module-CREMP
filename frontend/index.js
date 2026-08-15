// Module entry point. mff-core's auto-loader (App_frontend/src/core/moduleLoader.js)
// finds this file and calls register(coreApi) once at app startup - see
// docs/coreApi.md for the full coreApi contract. This file is the ONLY place
// this module's frontend talks to core.
//
// Pick ONE of the two registration calls below depending on how this module
// should appear in the app - not both for the same piece of UI:
//   - registerDashboardTab: embeds as an extra tab inside the existing
//     Dashboard tab bar. Good for something small/contextual.
//   - registerMenuPage: gets its own standalone page, reached via a button in
//     the left-hand sidebar and its own route. Good for a module with enough
//     of its own UI to deserve a full page.
import ExampleTab from './components/ExampleTab';
import manifest from '../module.manifest.json';

export function register(coreApi) {
  coreApi.registerDashboardTab(manifest.id, {
    key: manifest.id,
    label: manifest.label,
    component: () => <ExampleTab coreApi={coreApi} />
  });

  // Example of the standalone-page alternative (commented out - use one or
  // the other for a given piece of UI, not both):
  //
  // coreApi.registerMenuPage(manifest.id, {
  //   key: manifest.id,
  //   label: manifest.label,
  //   path: `/${manifest.id}`,
  //   component: () => <ExamplePage coreApi={coreApi} />
  // });
}
