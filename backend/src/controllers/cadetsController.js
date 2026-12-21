const { pool } = require('../config/db');

async function list(req, res) {
  try {
    const { group_id, search } = req.query;
    let sql = `
      SELECT c.id, c.full_name, c.birth_date, c.registration_address, c.residence_address,
             c.military_rank, c.group_id, g.name AS group_name, c.created_at
      FROM cadets c
      LEFT JOIN groups g ON g.id = c.group_id
      WHERE 1=1
    `;
    const params = [];
    let i = 1;
    if (group_id) {
      sql += ` AND c.group_id = $${i++}`;
      params.push(group_id);
    }
    if (search) {
      sql += ` AND c.full_name ILIKE $${i++}`;
      params.push(`%${search}%`);
    }
    sql += ` ORDER BY c.full_name`;

    const { rows } = await pool.query(sql, params);
    res.json({ cadets: rows });
  } catch (err) {
    console.error('cadets list error:', err);
    res.status(500).json({ error: 'Ошибка загрузки курсантов' });
  }
}

async function getById(req, res) {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      `SELECT c.id, c.full_name, c.birth_date, c.registration_address, c.residence_address,
              c.military_rank, c.group_id, g.name AS group_name
       FROM cadets c
       LEFT JOIN groups g ON g.id = c.group_id
       WHERE c.id = $1`,
      [id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Курсант не найден' });
    res.json({ cadet: rows[0] });
  } catch (err) {
    console.error('cadet get error:', err);
    res.status(500).json({ error: 'Ошибка загрузки курсанта' });
  }
}

async function create(req, res) {
  // Только старшая группа и администратор могут создавать/редактировать курсантов
  if (!['senior_group', 'administrator'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }
  const { full_name, birth_date, registration_address, residence_address, military_rank, group_id } = req.body || {};
  if (!full_name || !birth_date || !military_rank) {
    return res.status(400).json({ error: 'Укажите ФИО, дату рождения и звание' });
  }
  try {
    const { rows } = await pool.query(
      `INSERT INTO cadets (group_id, full_name, birth_date, registration_address, residence_address, military_rank, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       RETURNING id, full_name, birth_date, registration_address, residence_address, military_rank, group_id`,
      [group_id || null, full_name, birth_date, registration_address || null, residence_address || null, military_rank]
    );
    res.status(201).json({ cadet: rows[0] });
  } catch (err) {
    console.error('cadet create error:', err);
    res.status(500).json({ error: 'Ошибка создания курсанта' });
  }
}

async function update(req, res) {
  if (!['senior_group', 'administrator'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }
  const { id } = req.params;
  const { full_name, birth_date, registration_address, residence_address, military_rank, group_id } = req.body || {};
  try {
    const { rows } = await pool.query(
      `UPDATE cadets
       SET full_name = COALESCE($1, full_name),
           birth_date = COALESCE($2, birth_date),
           registration_address = COALESCE($3, registration_address),
           residence_address = COALESCE($4, residence_address),
           military_rank = COALESCE($5, military_rank),
           group_id = COALESCE($6, group_id),
           updated_at = NOW()
       WHERE id = $7
       RETURNING id, full_name, birth_date, registration_address, residence_address, military_rank, group_id`,
      [full_name, birth_date, registration_address, residence_address, military_rank, group_id, id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Курсант не найден' });
    res.json({ cadet: rows[0] });
  } catch (err) {
    console.error('cadet update error:', err);
    res.status(500).json({ error: 'Ошибка обновления курсанта' });
  }
}

async function remove(req, res) {
  if (req.user.role !== 'administrator') {
    return res.status(403).json({ error: 'Только администратор' });
  }
  const { id } = req.params;
  try {
    const { rowCount } = await pool.query('DELETE FROM cadets WHERE id = $1', [id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Курсант не найден' });
    res.json({ ok: true });
  } catch (err) {
    console.error('cadet delete error:', err);
    res.status(500).json({ error: 'Ошибка удаления курсанта' });
  }
}

module.exports = { list, getById, create, update, remove };
