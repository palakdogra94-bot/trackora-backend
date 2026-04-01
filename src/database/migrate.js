/**
 * src/database/migrate.js
 *
 * Run with:  node src/database/migrate.js
 *
 * Uses Sequelize's sync() to create/update tables based on model definitions.
 * Uses ALTER so existing tables are not dropped (safe for production re-runs).
 *
 * To RESET the database (destructive – drops all tables first):
 *   node src/database/migrate.js --force
 */

require("dotenv").config();
const { sequelize } = require("../models");
const logger = require("../config/logger");

const force = process.argv.includes("--force");

(async () => {
  try {
    await sequelize.authenticate();
    logger.info("Database connection established.");

    if (force) {
      logger.warn(
        "--force flag detected. All tables will be DROPPED and recreated.",
      );
    }

    // Disable FK checks so ALTER TABLE can modify constrained columns,
    // then re-enable them after sync completes.
    await sequelize.query("SET FOREIGN_KEY_CHECKS = 0");
    try {
      await sequelize.sync({ force, alter: !force });
    } finally {
      await sequelize.query("SET FOREIGN_KEY_CHECKS = 1");
    }
    logger.info("All tables synced successfully.");
    process.exit(0);
  } catch (err) {
    logger.error("Migration failed:", err);
    process.exit(1);
  }
})();
