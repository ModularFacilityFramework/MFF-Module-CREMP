// Server-side check for this module's own tabs, the same rule Dashboard.js
// uses to show them: staff see every tab; anyone else only a tab one of their
// roles was granted on the Page Access tab (table cremp_page_access).
// Mount it on every route that serves a tab's data.

// The roles core's useRoles(...).canManageUsers covers (core API doc).
const STAFF_ROLES = ['developer', 'administrator', 'facility_manager', 'facility_staff'];

module.exports = function buildRequireTab(coreApi) {
  return function requireTab(pageKey) {
    return async (req, res, next) => {
      let allowed = false;
      let conn;
      try {
        const roles = await coreApi.getUserRoles(req.user);
        if (roles.some(role => STAFF_ROLES.includes(role))) {
          allowed = true;
        } else if (roles.length > 0) {
          conn = await coreApi.pool.getConnection();
          const rows = await conn.query('SELECT role FROM cremp_page_access WHERE page_key = ?', [pageKey]);
          allowed = rows.some(row => roles.includes(row.role));
        }
      } catch (err) {
        console.error(`[cremp] tab access check failed for ${pageKey}:`, err);
        return res.status(500).json({ error: 'Failed to check access' });
      } finally {
        if (conn) conn.release();
      }
      if (!allowed) return res.status(403).json({ error: 'You do not have access to this tab' });
      return next();
    };
  };
};
