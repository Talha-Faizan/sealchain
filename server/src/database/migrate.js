const fs = require("fs");
const path = require("path");
const { pool } = require("../config/database");

async function runMigration() {
  console.log("Running SealChain database migration...");
  try {
    const sqlPath = path.join(__dirname, "schema.sql");
    const sql = fs.readFileSync(sqlPath, "utf-8");
    await pool.query(sql);
    console.log("Database schema successfully migrated!");
  } catch (error) {
    console.error("Migration error:", error.message);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  runMigration();
}

module.exports = runMigration;
