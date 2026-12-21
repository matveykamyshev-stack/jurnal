const { pool } = require('../config/db');

async function users(req, res) {
  if (req.user.role !== 'administrator') {
    return res.status(403).json({ error: 'Только администратор' });
  }
  try {
    const { rows } = await pool.query(
      `SELECT u.id, u.username, u.role, u.group_id, g.name AS group_name,
              u.cadet_id, c.full_name AS cadet_name, u.is_active, u.created_at
       FROM users u
       LEFT JOIN groups g ON g.id = u.group_id
       LEFT JOIN cadets c ON c.id = u.cadet_id
       ORDER BY u.username`
    );
    res.json({ users: rows });
  } catch (err) {
    console.error('admin users error:', err);
    res.status(500).json({ error: 'Ошибка пользователей' });
  }
}

async function updateUser(req, res) {
  if (req.user.role !== 'administrator') {
    return res.status(403).json({ error: 'Только администратор' });
  }
  const { id } = req.params;
  const { role, group_id, cadet_id, is_active } = req.body || {};
  try {
    const sets = [];
    const params = [];
    let i = 1;
    if (role !== undefined) { sets.push(`role = $${i++}`); params.push(role); }
    if (group_id !== undefined) { sets.push(`group_id = $${i++}`); params.push(group_id); }
    if (cadet_id !== undefined) { sets.push(`cadet_id = $${i++}`); params.push(cadet_id); }
    if (is_active !== undefined) { sets.push(`is_active = $${i++}`); params.push(is_active); }
    if (sets.length === 0) return res.status(400).json({ error: 'Нет полей для обновления' });
    params.push(id);

    const { rows } = await pool.query(
      `UPDATE users SET ${sets.join(', ')} WHERE id = $${i} RETURNING id, username, role, is_active`,
      params
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Пользователь не найден' });
    res.json({ user: rows[0] });
  } catch (err) {
    console.error('admin update user error:', err);
    res.status(500).json({ error: 'Ошибка обновления пользователя' });
  }
}

async function activationCodes(req, res) {
  if (req.user.role !== 'administrator') {
    return res.status(403).json({ error: 'Только администратор' });
  }
  try {
    const { rows } = await pool.query(
      `SELECT id, code, is_used, used_by_user_id, used_at, expires_at, created_at
       FROM activation_codes
       ORDER BY created_at DESC LIMIT 200`
    );
    res.json({ codes: rows });
  } catch (err) {
    console.error('admin codes error:', err);
    res.status(500).json({ error: 'Ошибка кодов активации' });
  }
}

async function actionLog(req, res) {
  if (req.user.role !== 'administrator') {
    return res.status(403).json({ error: 'Только администратор' });
  }
  try {
    const { from, to, limit = 100 } = req.query;
    let sql = `
      SELECT al.id, al.user_id, u.username, al.action, al.entity_type, al.entity_id,
             al.details, al.created_at
      FROM action_log al
      LEFT JOIN users u ON u.id = al.user_id
      WHERE 1=1
    `;
    const params = [];
    let i = 1;
    if (from) { sql += ` AND al.created_at >= $${i++}`; params.push(from); }
    if (to) { sql += ` AND al.created_at <= $${i++}`; params.push(to); }
    sql += ` ORDER BY al.created_at DESC LIMIT $${i++}`;
    params.push(Number(limit));
    const { rows } = await pool.query(sql, params);
    res.json({ log: rows });
  } catch (err) {
    console.error('admin log error:', err);
    res.status(500).json({ error: 'Ошибка журнала действий' });
  }
}

async function notifications(req, res) {
  if (req.user.role !== 'administrator') {
    return res.status(403).json({ error: 'Только администратор' });
  }
  try {
    const { rows } = await pool.query(
      `SELECT n.id, n.user_id, u.username, n.title, n.message, n.is_read, n.created_at
       FROM notifications n
       LEFT JOIN users u ON u.id = n.user_id
       ORDER BY n.created_at DESC LIMIT 100`
    );
    res.json({ notifications: rows });
  } catch (err) {
    console.error('admin notifications error:', err);
    res.status(500).json({ error: 'Ошибка уведомлений' });
  }
}

module.exports = { users, updateUser, activationCodes, actionLog, notifications };
