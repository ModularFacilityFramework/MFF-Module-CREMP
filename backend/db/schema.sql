-- This module's own tables. No migrations, ever - this file is the single
-- source of truth for this module's schema, edited directly (same rule as
-- mff-core's own App_backend/install/schema.sql). Every table MUST be
-- prefixed with module.manifest.json's tablePrefix ("example_" by default -
-- rename both together if you rename the module).
--
-- Imported by scripts/install-into-core.js against the SAME database
-- mff-core's own schema lives in (one physical database, shared by core and
-- every module - see mff-core's CLAUDE.md "Database" section) and, for local
-- dev, by dev/db/dev-setup.js against a throwaway <id>_dev database.

CREATE TABLE IF NOT EXISTS example_things (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  owner_id BIGINT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY idx_owner_id (owner_id)
  -- No FK to setup_users(id) here on purpose: this file also runs standalone
  -- against dev/db/dev-setup.js's throwaway <id>_dev database, which has no
  -- setup_users table at all. Add the FK back in when installing into a real
  -- core database if you want it enforced there (core's own schema.sql
  -- pattern shows the FK syntax to copy).
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
