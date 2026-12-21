const { pool } = require('../config/db');

async function list(req, res) {
  try {
    const { cadet_id, subject_id, group_id, from, to } = req.query;

    // Курсант видит только свои оценки
    if (req.user.role === 'cadet') {
      if (!req.user.cadet_id) {
        return res.json({ grades: [], stats: { avg: 0, count: 0 } });
      }
      // игнорируем чужие фильтры
    }

    let sql = `
      SELECT g.id, g.cadet_id, c.full_name AS cadet_name, g.subject_id, s.name AS subject_name,
             g.grade, g.grade_date, g.teacher_id, u.username AS teacher_name, g.created_at
      FROM grades g
      JOIN cadets c ON c.id = g.cadet_id
      JOIN subjects s ON s.id = g.subject_id
      LEFT JOIN users u ON u.id = g.teacher_id
      WHERE 1=1
    `;
    const params = [];
    let i = 1;

    if (req.user.role === 'cadet') {
      sql += ` AND g.cadet_id = $${i++}`;
      params.push(req.user.cadet_id);
    } else {
      if (cadet_id) { sql += ` AND g.cadet_id = $${i++}`; params.push(cadet_id); }
      if (subject_id) { sql += ` AND g.subject_id = $${i++}`; params.push(subject_id); }
      if (group_id) { sql += ` AND c.group_id = $${i++}`; params.push(group_id); }
    }
    if (from) { sql += ` AND g.grade_date >= $${i++}`; params.push(from); }
    if (to) { sql += ` AND g.grade_date <= $${i++}`; params.push(to); }

    sql += ` ORDER BY g.grade_date DESC, c.full_name`;

    const { rows } = await pool.query(sql, params);

    // Статистика по среднему баллу
    let statsSql = `
      SELECT AVG(g.grade)::numeric(10,2) AS avg_grade, COUNT(*) AS count,
             MIN(g.grade) AS min_grade, MAX(g.grade) AS max_grade
      FROM grades g
      JOIN cadets c ON c.id = g.cadet_id
      WHERE 1=1
    `;
    const sParams = [];
    let si = 1;
    if (req.user.role === 'cadet') {
      statsSql += ` AND g.cadet_id = $${si++}`;
      sParams.push(req.user.cadet_id);
    } else {
      if (cadet_id) { statsSql += ` AND g.cadet_id = $${si++}`; sParams.push(cadet_id); }
      if (subject_id) { statsSql += ` AND g.subject_id = $${si++}`; sParams.push(subject_id); }
      if (group_id) { statsSql += ` AND c.group_id = $${si++}`; sParams.push(group_id); }
    }
    if (from) { statsSql += ` AND g.grade_date >= $${si++}`; sParams.push(from); }
    if (to) { statsSql += ` AND g.grade_date <= $${si++}`; sParams.push(to); }

    const sRes = await pool.query(statsSql, sParams);

    res.json({
      grades: rows,
      stats: {
        avg: sRes.rows[0].avg_grade ? Number(sRes.rows[0].avg_grade) : 0,
        count: Number(sRes.rows[0].count || 0),
        min: sRes.rows[0].min_grade ? Number(sRes.rows[0].min_grade) : null,
        max: sRes.rows[0].max_grade ? Number(sRes.rows[0].max_grade) : null,
      },
    });
  } catch (err) {
    console.error('grades list error:', err);
    res.status(500).json({ error: 'Ошибка загрузки оценок' });
  }
}

async function create(req, res) {
  if (!['senior_group', 'administrator'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }
  const { cadet_id, subject_id, grade, grade_date } = req.body || {};
  if (!cadet_id || !subject_id || !grade) {
    return res.status(400).json({ error: 'Укажите курсанта, предмет и оценку' });
  }
  const g = Number(grade);
  if (!Number.isInteger(g) || g < 2 || g > 5) {
    return res.status(400).json({ error: 'Оценка должна быть целым числом от 2 до 5' });
  }
  try {
    const { rows } = await pool.query(
      `INSERT INTO grades (cadet_id, subject_id, grade, grade_date, teacher_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
       RETURNING id, cadet_id, subject_id, grade, grade_date, teacher_id`,
      [cadet_id, subject_id, g, grade_date || null, req.user.sub]
    );
    res.status(201).json({ grade: rows[0] });
  } catch (err) {
    console.error('grade create error:', err);
    res.status(500).json({ error: 'Ошибка создания оценки' });
  }
}

async function update(req, res) {
  if (!['senior_group', 'administrator'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }
  const { id } = req.params;
  const { grade, grade_date, subject_id } = req.body || {};
  try {
    const sets = [];
    const params = [];
    let i = 1;
    if (grade !== undefined) {
      const g = Number(grade);
      if (!Number.isInteger(g) || g < 2 || g > 5) return res.status(400).json({ error: 'Оценка 2..5' });
      sets.push(`grade = $${i++}`); params.push(g);
    }
    if (grade_date !== undefined) { sets.push(`grade_date = $${i++}`); params.push(grade_date); }
    if (subject_id !== undefined) { sets.push(`subject_id = $${i++}`); params.push(subject_id); }
    sets.push(`updated_at = NOW()`);
    params.push(id);

    const { rows } = await pool.query(
      `UPDATE grades SET ${sets.join(', ')} WHERE id = $${i} RETURNING id, cadet_id, subject_id, grade, grade_date`,
      params
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Оценка не найдена' });
    res.json({ grade: rows[0] });
  } catch (err) {
    console.error('grade update error:', err);
    res.status(500).json({ error: 'Ошибка обновления оценки' });
  }
}

async function remove(req, res) {
  if (req.user.role !== 'administrator') {
    return res.status(403).json({ error: 'Только администратор' });
  }
  const { id } = req.params;
  try {
    const { rowCount } = await pool.query('DELETE FROM grades WHERE id = $1', [id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Оценка не найдена' });
    res.json({ ok: true });
  } catch (err) {
    console.error('grade delete error:', err);
    res.status(500).json({ error: 'Ошибка удаления оценки' });
  }
}

module.exports = { list, create, update, remove };
