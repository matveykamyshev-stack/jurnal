const { pool } = require('../config/db');

async function list(req, res) {
  try {
    const { from, to } = req.query;
    let sql = `
      SELECT d.id, d.title, d.duty_date, d.shift, d.assigned_group_id, g.name AS group_name, d.created_at
      FROM duties d
      LEFT JOIN groups g ON g.id = d.assigned_group_id
      WHERE 1=1
    `;
    const params = [];
    let i = 1;
    if (from) { sql += ` AND d.duty_date >= $${i++}`; params.push(from); }
    if (to) { sql += ` AND d.duty_date <= $${i++}`; params.push(to); }
    sql += ` ORDER BY d.duty_date ASC, d.title`;

    const { rows } = await pool.query(sql, params);
    res.json({ duties: rows });
  } catch (err) {
    console.error('duties list error:', err);
    res.status(500).json({ error: 'Ошибка графика нарядов' });
  }
}

async function create(req, res) {
  if (!['senior_group', 'administrator'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }
  const { title, duty_date, shift, assigned_group_id } = req.body || {};
  if (!title || !duty_date) return res.status(400).json({ error: 'Укажите название и дату наряда' });
  try {
    const { rows } = await pool.query(
      `INSERT INTO duties (title, duty_date, shift, assigned_group_id, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id, title, duty_date, shift, assigned_group_id`,
      [title, duty_date, shift || null, assigned_group_id || null]
    );
    res.status(201).json({ duty: rows[0] });
  } catch (err) {
    console.error('duty create error:', err);
    res.status(500).json({ error: 'Ошибка создания наряда' });
  }
}

async function remove(req, res) {
  if (req.user.role !== 'administrator') {
    return res.status(403).json({ error: 'Только администратор' });
  }
  const { id } = req.params;
  try {
    const { rowCount } = await pool.query('DELETE FROM duties WHERE id = $1', [id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Наряд не найден' });
    res.json({ ok: true });
  } catch (err) {
    console.error('duty delete error:', err);
    res.status(500).json({ error: 'Ошибка удаления наряда' });
  }
}

/**
 * POST /duties/:id/complete
 * Отметить отбытие наряда курсантом (старшая группа / админ).
 * Тело: { cadet_id }
 */
async function complete(req, res) {
  if (!['senior_group', 'administrator'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }
  const { id } = req.params;
  const { cadet_id } = req.body || {};
  if (!cadet_id) return res.status(400).json({ error: 'Укажите курсанта' });
  try {
    const { rows } = await pool.query(
      `INSERT INTO duty_completions (duty_id, cadet_id, completed_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (duty_id, cadet_id) DO NOTHING
       RETURNING id, duty_id, cadet_id, completed_at`,
      [id, cadet_id]
    );
    if (rows.length === 0) {
      return res.status(409).json({ error: 'Наряд уже отбыт этим курсантом' });
    }
    res.json({ completion: rows[0] });
  } catch (err) {
    console.error('duty complete error:', err);
    res.status(500).json({ error: 'Ошибка отметки наряда' });
  }
}

/**
 * GET /duties/stats
 * Статистика нарядов по курсанту (сколько отбыт, следующие даты).
 */
async function stats(req, res) {
  const cadet_id = req.query.cadet_id || req.user.cadet_id;
  if (!cadet_id) return res.status(400).json({ error: 'Курсант не определён' });
  try {
    const doneRes = await pool.query(
      `SELECT COUNT(*) AS done FROM duty_completions WHERE cadet_id = $1`,
      [cadet_id]
    );
    const nextRes = await pool.query(
      `SELECT d.id, d.title, d.duty_date, d.shift
       FROM duties d
       LEFT JOIN duty_completions dc ON dc.duty_id = d.id AND dc.cadet_id = $1
       WHERE dc.id IS NULL AND d.duty_date > CURRENT_DATE
       ORDER BY d.duty_date ASC
       LIMIT 5`,
      [cadet_id]
    );
    res.json({
      cadet_id,
      done: Number(doneRes.rows[0].done || 0),
      upcoming: nextRes.rows,
    });
  } catch (err) {
    console.error('duty stats error:', err);
    res.status(500).json({ error: 'Ошибка статистики нарядов' });
  }
}

module.exports = { list, create, remove, complete, stats };
