require('dotenv').config();

const pool = require('../src/config/database');

async function grantAdmin(email) {
  const normalizedEmail = email?.trim().toLowerCase();
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Provide the email address of an existing account.');
  }

  const result = await pool.query(
    `UPDATE users
     SET role = 'admin'
     WHERE email = $1
     RETURNING email`,
    [normalizedEmail]
  );
  if (result.rowCount === 0) {
    throw new Error('No account exists for that email. Register the account first.');
  }

  console.info(`Administrator access granted to ${result.rows[0].email}.`);
}

grantAdmin(process.argv[2])
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
