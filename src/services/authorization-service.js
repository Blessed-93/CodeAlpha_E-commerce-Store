const pool = require('../config/database');

async function getUserRole(userId) {
  const result = await pool.query(
    'SELECT role FROM users WHERE id = $1',
    [userId]
  );
  return result.rows[0]?.role ?? null;
}

module.exports = { getUserRole };
