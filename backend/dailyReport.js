// CREMP's part of core's daily report (core v0.1.379): "A module's part of the
// daily report" in docs/MFF-Core_module-core-api.md.
//
// This module holds no record of CREMP's work yet (its screens are not built
// and it runs no jobs of its own), so there is nothing to say for any day: it
// answers null and core lists CREMP under "Nothing to report". When the module
// can read real work for a day, build the answer here.
async function build() {
  return null;
}

module.exports = function registerDailyReport(coreApi) {
  if (!coreApi.registerDailyReport) return; // core older than 0.1.379
  try {
    coreApi.registerDailyReport(build, { area: 'data' });
  } catch (err) {
    console.error('[cremp] Daily report not registered:', err);
  }
};
