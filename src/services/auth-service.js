const bcrypt = require('bcrypt');
const pool = require('../config/database');
const HttpError = require('../errors/http-error');
const {
  createPasswordResetToken,
  hashPasswordResetToken,
  isValidPasswordResetToken
} = require('../utils/password-reset-token');

const BCRYPT_ROUNDS = 12;
const PASSWORD_RESET_TTL_MINUTES = 30;

function serializeUser(user) {
  return {
    id: String(user.id),
    fullName: user.full_name,
    email: user.email,
    phone: user.phone,
    role: user.role || 'customer',
    createdAt: user.created_at
  };
}

async function registerUser({ fullName, email, phone, password }) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  try {
    const result = await pool.query(
      `INSERT INTO users (full_name, email, phone, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, full_name, email, phone, role, created_at`,
      [fullName, email, phone, passwordHash]
    );
    return serializeUser(result.rows[0]);
  } catch (error) {
    if (error.code === '23505' && error.constraint === 'users_email_unique_idx') {
      throw new HttpError(409, 'An account with that email address already exists.');
    }
    throw error;
  }
}

async function authenticateUser(email, password) {
  const result = await pool.query(
    `SELECT id, full_name, email, phone, password_hash, role, created_at
     FROM users
     WHERE email = $1`,
    [email]
  );
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return null;
  }
  return user;
}

async function getUserById(userId) {
  const result = await pool.query(
    `SELECT id, full_name, email, phone, role, created_at
     FROM users
     WHERE id = $1`,
    [userId]
  );
  return result.rows[0] ? serializeUser(result.rows[0]) : null;
}

async function updateUserProfile(userId, { fullName, phone }) {
  const result = await pool.query(
    `UPDATE users
     SET full_name = $1, phone = $2
     WHERE id = $3
     RETURNING id, full_name, email, phone, role, created_at`,
    [fullName, phone, userId]
  );
  if (result.rowCount === 0) {
    throw new HttpError(401, 'Your session is no longer valid. Please sign in again.');
  }
  return serializeUser(result.rows[0]);
}

async function changeUserPassword({ userId, currentPassword, newPassword, sessionId }) {
  const result = await pool.query(
    'SELECT password_hash FROM users WHERE id = $1',
    [userId]
  );
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(currentPassword, user.password_hash))) {
    throw new HttpError(400, 'Current password is incorrect.');
  }

  const newPasswordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  const client = await pool.connect();
  let transactionStarted = false;
  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const updateResult = await client.query(
      `UPDATE users
       SET password_hash = $1
       WHERE id = $2 AND password_hash = $3`,
      [newPasswordHash, userId, user.password_hash]
    );
    if (updateResult.rowCount !== 1) {
      throw new HttpError(409, 'Your password changed in another request. Please try again.');
    }

    await client.query(
      `DELETE FROM user_sessions
       WHERE sid <> $1 AND sess ->> 'userId' = $2`,
      [sessionId, String(userId)]
    );
    await client.query(
      `UPDATE password_reset_tokens
       SET used_at = now()
       WHERE user_id = $1 AND used_at IS NULL`,
      [userId]
    );

    await client.query('COMMIT');
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error('Unable to roll back password change:', rollbackError);
      }
    }
    throw error;
  } finally {
    client.release();
  }
}

async function createPasswordReset(email) {
  const client = await pool.connect();
  let transactionStarted = false;
  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const userResult = await client.query(
      'SELECT id, email FROM users WHERE email = $1 FOR UPDATE',
      [email]
    );
    if (userResult.rowCount === 0) {
      await client.query('COMMIT');
      transactionStarted = false;
      return null;
    }

    const user = userResult.rows[0];
    const token = createPasswordResetToken();
    await client.query('DELETE FROM password_reset_tokens WHERE user_id = $1', [user.id]);
    await client.query(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, now() + interval '${PASSWORD_RESET_TTL_MINUTES} minutes')`,
      [user.id, hashPasswordResetToken(token)]
    );

    await client.query('COMMIT');
    transactionStarted = false;
    return { email: user.email, token };
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error('Unable to roll back password reset request:', rollbackError);
      }
    }
    throw error;
  } finally {
    client.release();
  }
}

async function invalidatePasswordResetToken(token) {
  await pool.query(
    `UPDATE password_reset_tokens
     SET used_at = now()
     WHERE token_hash = $1 AND used_at IS NULL`,
    [hashPasswordResetToken(token)]
  );
}

async function resetUserPassword({ token, newPassword }) {
  if (!isValidPasswordResetToken(token)) {
    throw new HttpError(400, 'This password reset link is invalid or has expired.');
  }

  const tokenHash = hashPasswordResetToken(token);
  const client = await pool.connect();
  let transactionStarted = false;
  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const candidateResult = await client.query(
      `SELECT user_id
       FROM password_reset_tokens
       WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()`,
      [tokenHash]
    );
    if (candidateResult.rowCount === 0) {
      throw new HttpError(400, 'This password reset link is invalid or has expired.');
    }

    const userId = candidateResult.rows[0].user_id;
    const userResult = await client.query(
      'SELECT id FROM users WHERE id = $1 FOR UPDATE',
      [userId]
    );
    if (userResult.rowCount === 0) {
      throw new HttpError(400, 'This password reset link is invalid or has expired.');
    }

    const tokenResult = await client.query(
      `SELECT id
       FROM password_reset_tokens
       WHERE token_hash = $1 AND user_id = $2 AND used_at IS NULL AND expires_at > now()
       FOR UPDATE`,
      [tokenHash, userId]
    );
    if (tokenResult.rowCount === 0) {
      throw new HttpError(400, 'This password reset link is invalid or has expired.');
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await client.query(
      'UPDATE users SET password_hash = $1 WHERE id = $2',
      [passwordHash, userId]
    );
    await client.query(
      `UPDATE password_reset_tokens
       SET used_at = now()
       WHERE user_id = $1 AND used_at IS NULL`,
      [userId]
    );
    await client.query(
      `DELETE FROM user_sessions
       WHERE sess ->> 'userId' = $1`,
      [String(userId)]
    );

    await client.query('COMMIT');
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error('Unable to roll back password reset:', rollbackError);
      }
    }
    throw error;
  } finally {
    client.release();
  }
}

async function listUserOrders(userId) {
  const result = await pool.query(
    `SELECT o.order_reference, o.total_amount::text, o.order_status,
            o.payment_status, o.created_at, COUNT(oi.id)::integer AS item_count
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     WHERE o.user_id = $1
     GROUP BY o.id
     ORDER BY o.created_at DESC, o.id DESC`,
    [userId]
  );

  return result.rows.map((order) => ({
    orderReference: order.order_reference,
    totalAmount: order.total_amount,
    orderStatus: order.order_status,
    paymentStatus: order.payment_status,
    createdAt: order.created_at,
    itemCount: order.item_count
  }));
}

module.exports = {
  authenticateUser,
  changeUserPassword,
  createPasswordReset,
  getUserById,
  invalidatePasswordResetToken,
  listUserOrders,
  registerUser,
  resetUserPassword,
  updateUserProfile
};
