require('dotenv').config();

const fs = require('node:fs/promises');
const path = require('node:path');
const pool = require('../src/config/database');

const migrationsDirectory = path.join(__dirname, '..', 'database', 'migrations');
const migrationPattern = /^\d{3}_[a-z0-9_-]+\.sql$/i;
const migrationLockId = 746219308;

async function runMigrations() {
  let client;
  try {
    client = await pool.connect();
    await client.query('SELECT pg_advisory_lock($1)', [migrationLockId]);
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    const filenames = (await fs.readdir(migrationsDirectory))
      .filter((filename) => migrationPattern.test(filename))
      .sort();

    for (const filename of filenames) {
      const applied = await client.query(
        'SELECT 1 FROM schema_migrations WHERE filename = $1',
        [filename]
      );
      if (applied.rowCount > 0) {
        console.info(`Already applied ${filename}`);
        continue;
      }

      const sql = await fs.readFile(path.join(migrationsDirectory, filename), 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query(
          'INSERT INTO schema_migrations (filename) VALUES ($1)',
          [filename]
        );
        await client.query('COMMIT');
        console.info(`Applied ${filename}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw new Error(`Migration ${filename} failed.`, { cause: error });
      }
    }

    if (filenames.length === 0) {
      console.info('No database migrations found.');
    }
  } finally {
    if (client) {
      client.release();
    }
  }
}

runMigrations().catch((error) => {
  console.error('Database migration failed:', error);
  process.exitCode = 1;
}).finally(() => pool.end());
