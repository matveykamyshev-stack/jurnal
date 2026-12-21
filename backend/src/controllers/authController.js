const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { generateCode } = require('../services/codeGenerator');

const SALT_ROUNDS = 10;

/**
 * POST /auth/activate
 * Активация аккаунта по одноразовому коду + установка пароля.
 * Доступно без предварительной авторизации.
 */
async function activate(req, res) {
  const { code, username, password } = req.body || {};
  if (!code || !username || !password) {
    return res.status(400).json({ error: 'Укажите код активации, логин и пароль' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Пароль должен быть не менее 8 символов' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Находим неиспользованный, не истёкший код
    const codeRes = await client.query(
      `SELECT id, code, expires_at, is_used FROM activation_codes
       WHERE code = $1 AND is_used = FALSE AND expires_at > NOW()`,
      [code]
    );
    if (codeRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Код активации неверен, использован или истёк' });
    }

    // Логин уникален
    const existing = await client.query('SELECT id FROM users WHERE username = $1', [username]);
    if (existing.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Логин уже занят' });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // Создаём пользователя с ролью курсанта по умолчанию
    const userRes = await client.query(
      `INSERT INTO users (username, password_hash, role, is_active, created_at)
       VALUES ($1, $2, 'cadet', TRUE, NOW())
       RETURNING id, username, role`,
      [username, passwordHash]
    );
    const user = userRes.rows[0];

    // Помечаем код использованным
    await client.query(
      `UPDATE activation_codes SET is_used = TRUE, used_by_user_id = $1, used_at = NOW()
       WHERE id = $2`,
      [user.id, codeRes.rows[0].id]
    );

    await client.query('COMMIT');

    const token = jwt.sign(
      { sub: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    return res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('activate error:', err);
    return res.status(500).json({ error: 'Ошибка активации аккаунта' });
  } finally {
    client.release();
  }
}

/**
 * POST /auth/login
 * Вход по логину и паролю.
 */
async function login(req, res) {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Укажите логин и пароль' });
  }

  try {
    const userRes = await pool.query(
      `SELECT id, username, password_hash, role, group_id, cadet_id, is_active
       FROM users WHERE username = $1`,
      [username]
    );
    if (userRes.rows.length === 0) {
      return res.status(401).json({ error: 'Неверный логин или пароль' });
    }
    const user = userRes.rows[0];
    if (!user.is_active) {
      return res.status(401).json({ error: 'Аккаунт деактивирован' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Неверный логин или пароль' });
    }

    const token = jwt.sign(
      { sub: user.id, username: user.username, role: user.role, group_id: user.group_id, cadet_id: user.cadet_id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        group_id: user.group_id,
        cadet_id: user.cadet_id,
      },
    });
  } catch (err) {
    console.error('login error:', err);
    return res.status(500).json({ error: 'Ошибка входа' });
  }
}

/**
 * GET /auth/me
 * Текущий пользователь.
 */
async function me(req, res) {
  try {
    const userRes = await pool.query(
      `SELECT id, username, role, group_id, cadet_id, is_active, created_at
       FROM users WHERE id = $1`,
      [req.user.sub]
    );
    if (userRes.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    res.json({ user: userRes.rows[0] });
  } catch (err) {
    console.error('me error:', err);
    res.status(500).json({ error: 'Ошибка получения профиля' });
  }
}

/**
 * POST /auth/admin/activation-codes
 * Админ: сгенерировать пакет кодов активации.
 * Тело: { count?: number, ttlDays?: number }
 */
async function generateActivationCodes(req, res) {
  if (req.user.role !== 'administrator') {
    return res.status(403).json({ error: 'Только администратор' });
  }
  const { count = 50, ttlDays = 30 } = req.body || {};
  const n = Math.min(Math.max(Number(count) || 50, 1), 500);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const exp = new Date(Date.now() + ttlDays * 86400000);
    const codes = [];

    for (let i = 0; i < n; i++) {
      let code = '';
      for (let j = 0; j < 8; j++) code += chars[cryptoRandomInt(chars.length)];
      const ins = await client.query(
        `INSERT INTO activation_codes (code, expires_at, created_by, created_at)
         VALUES ($1, $2, $3, NOW()) RETURNING code`,
        [code, exp, req.user.sub]
      );
      codes.push(ins.rows[0].code);
    }
    await client.query('COMMIT');

    res.json({ generated: n, codes });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('generate codes error:', err);
    res.status(500).json({ error: 'Ошибка генерации кодов' });
  } finally {
    client.release();
  }
}

function cryptoRandomInt(max) {
  return Math.floor(crypto.randomInt ? crypto.randomInt(max) : Math.random() * max);
}

module.exports = { activate, login, me, generateActivationCodes };
