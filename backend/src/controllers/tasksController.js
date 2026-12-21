const { pool } = require('../config/db');

async function list(req, res) {
  try {
    const { search } = req.query;
    let sql = `
      SELECT t.id, t.title, t.description, t.subject_id, s.name AS subject_name,
             t.due_date, t.created_by, u.username AS creator_name, t.created_at, t.updated_at
      FROM tasks t
      LEFT JOIN subjects s ON s.id = t.subject_id
      LEFT JOIN users u ON u.id = t.created_by
      WHERE 1=1
    `;
    const params = [];
    let i = 1;
    if (search) {
      sql += ` AND (t.title ILIKE $${i++} OR t.description ILIKE $${i++})`;
      params.push(`%${search}%`, `%${search}%`);
    }
    sql += ` ORDER BY t.due_date ASC NULLS LAST, t.title`;

    const { rows } = await pool.query(sql, params);
    res.json({ tasks: rows });
  } catch (err) {
    console.error('tasks list error:', err);
    res.status(500).json({ error: 'Ошибка загрузки задач' });
  }
}

async function create(req, res) {
  if (!['senior_group', 'administrator'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }
  const { title, description, subject_id, due_date } = req.body || {};
  if (!title) return res.status(400).json({ error: 'Укажите название задачи' });
  try {
    const { rows } = await pool.query(
      `INSERT INTO tasks (title, description, subject_id, due_date, created_by, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
       RETURNING id, title, description, subject_id, due_date, created_by`,
      [title, description || null, subject_id || null, due_date || null, req.user.sub]
    );
    res.status(201).json({ task: rows[0] });
  } catch (err) {
    console.error('task create error:', err);
    res.status(500).json({ error: 'Ошибка создания задачи' });
  }
}

async function update(req, res) {
  if (!['senior_group', 'administrator'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }
  const { id } = req.params;
  const { title, description, subject_id, due_date } = req.body || {};
  try {
    const sets = [];
    const params = [];
    let i = 1;
    if (title !== undefined) { sets.push(`title = $${i++}`); params.push(title); }
    if (description !== undefined) { sets.push(`description = $${i++}`); params.push(description); }
    if (subject_id !== undefined) { sets.push(`subject_id = $${i++}`); params.push(subject_id); }
    if (due_date !== undefined) { sets.push(`due_date = $${i++}`); params.push(due_date); }
    sets.push(`updated_at = NOW()`);
    params.push(id);

    const { rows } = await pool.query(
      `UPDATE tasks SET ${sets.join(', ')} WHERE id = $${i} RETURNING *`,
      params
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Задача не найдена' });
    res.json({ task: rows[0] });
  } catch (err) {
    console.error('task update error:', err);
    res.status(500).json({ error: 'Ошибка обновления задачи' });
  }
}

async function remove(req, res) {
  if (req.user.role !== 'administrator') {
    return res.status(403).json({ error: 'Только администратор' });
  }
  const { id } = req.params;
  try {
    const { rowCount } = await pool.query('DELETE FROM tasks WHERE id = $1', [id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Задача не найдена' });
    res.json({ ok: true });
  } catch (err) {
    console.error('task delete error:', err);
    res.status(500).json({ error: 'Ошибка удаления задачи' });
  }
}

/**
 * POST /tasks/:id/complete
 * Подтверждение выполнения задачи и начисление звёзд (старшая группа / админ).
 * Тело: { cadet_id, stars_awarded, is_confirmed }
 */
async function complete(req, res) {
  if (!['senior_group', 'administrator'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }
  const { id } = req.params;
  const { cadet_id, stars_awarded = 0, is_confirmed = true } = req.body || {};
  if (!cadet_id) return res.status(400).json({ error: 'Укажите курсанта' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const upsert = await client.query(
      `INSERT INTO task_completions (task_id, cadet_id, is_confirmed, confirmed_by, confirmed_at, stars_awarded, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       ON CONFLICT (task_id, cadet_id) DO UPDATE
       SET is_confirmed = EXCLUDED.is_confirmed,
           confirmed_by = EXCLUDED.confirmed_by,
           confirmed_at = EXCLUDED.confirmed_at,
           stars_awarded = EXCLUDED.stars_awarded,
           created_at = NOW()
       RETURNING id, cadet_id, stars_awarded, is_confirmed`,
      [id, cadet_id, is_confirmed, req.user.sub, is_confirmed ? new Date() : null, Number(stars_awarded)]
    );
    const row = upsert.rows[0];

    if (Number(stars_awarded) > 0 && is_confirmed) {
      await client.query(
        `INSERT INTO star_history (cadet_id, change_type, amount, reason, event_date, responsible_id, related_table, related_id)
         VALUES ($1, 'accrual', $2, $3, NOW(), $4, 'task_completions', $5)`,
        [cadet_id, Number(stars_awarded), `Выполнение задачи id=${id}`, req.user.sub, row.id]
      );
    }

    await client.query('COMMIT');
    res.json({ completion: row });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('task complete error:', err);
    res.status(500).json({ error: 'Ошибка подтверждения задачи' });
  } finally {
    client.release();
  }
}

async function completions(req, res) {
  try {
    const { task_id, cadet_id } = req.query;
    let sql = `
      SELECT tc.id, tc.task_id, tc.cadet_id, c.full_name AS cadet_name,
             tc.is_confirmed, tc.confirmed_by, u.username AS confirmed_by_name,
             tc.confirmed_at, tc.stars_awarded, tc.created_at
      FROM task_completions tc
      JOIN cadets c ON c.id = tc.cadet_id
      LEFT JOIN users u ON u.id = tc.confirmed_by
      WHERE 1=1
    `;
    const params = [];
    let i = 1;
    if (task_id) { sql += ` AND tc.task_id = $${i++}`; params.push(task_id); }
    if (cadet_id) { sql += ` AND tc.cadet_id = $${i++}`; params.push(cadet_id); }
    sql += ` ORDER BY tc.created_at DESC`;
    const { rows } = await pool.query(sql, params);
    res.json({ completions: rows });
  } catch (err) {
    console.error('completions list error:', err);
    res.status(500).json({ error: 'Ошибка загрузки выполнений задач' });
  }
}

module.exports = { list, create, update, remove, complete, completions };
