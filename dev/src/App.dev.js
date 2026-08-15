// Renders whatever this module registers, with zero mff-core checkout
// present. Calls the module's REAL frontend/index.js register() (never a
// copy of it, reached via the ./module-frontend symlink -> ../../frontend)
// against the mock coreApi, then renders the first dashboard tab or menu
// page it finds - good enough for visual/manual dev, this isn't trying to
// reproduce Dashboard.js's or the sidebar's real chrome.
import React from 'react';
import mockCoreApi, { getDashboardTabs, getMenuPages } from './mockCoreApi.frontend';
import { register } from './module-frontend';

register(mockCoreApi);

function AppDev() {
  const tabs = getDashboardTabs();
  const pages = getMenuPages();
  const entry = tabs[0] || pages[0];

  return (
    <div style={{ fontFamily: 'sans-serif', maxWidth: 900, margin: '40px auto', padding: '0 20px' }}>
      <header style={{ borderBottom: '2px solid #007bff', paddingBottom: 12, marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 20 }}>{entry ? entry.label : 'Module'} — dev harness</h1>
        <p style={{ margin: '4px 0 0', color: '#666', fontSize: 13 }}>
          No mff-core checkout present. Logged in as devuser (roles: developer, from mockCoreApi.frontend.js).
        </p>
      </header>
      {entry ? (
        <entry.component />
      ) : (
        <p style={{ color: '#999' }}>
          Nothing registered yet — call coreApi.registerDashboardTab or coreApi.registerMenuPage
          from frontend/index.js's register().
        </p>
      )}
    </div>
  );
}

export default AppDev;
