const { pool } = require('../config/db');

async function types(req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT id, title, description, default_star_deduction, is_active, created_at
       FROM punishment_types
       ORDER BY title`
    );
    res.json({ types: rows });
  } catch (err) {
    console.error('punishment types error:', err);
    res.status(500).json({ error: 'Ошибка типов взысканий' });
  }
}

async function list(req, res) {
  try {
    const { cadet_id } = req.query;
    let sql = `
      SELECT p.id, p.cadet_id, c.full_name AS cadet_name, p.punishment_type_id,
             pt.title AS type_title, p.custom_star_deduction, p.reason,
             p.issued_by, u.username AS issued_by_name, p.issued_at
      FROM punishments p
      JOIN cadets c ON c.id = p.cadet_id
      JOIN punishment_types pt ON pt.id = p.punishment_type_id
      LEFT JOIN users u ON u.id = p.issued_by
      WHERE 1=1
    `;
    const params = [];
    let i = 1;
    if (cadet_id) { sql += ` AND p.cadet_id = $${i++}`; params.push(cadet_id); }
    sql += ` ORDER BY p.issued_at DESC`;
    const { rows } = await pool.query(sql, params);
    res.json({ punishments: rows });
  } catch (err) {
    console.error('punishments list error:', err);
    res.status(500).json({ error: 'Ошибка взысканий' });
  }
}

async function create(req, res) {
  if (!['senior_group', 'administrator'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }
  const { cadet_id, punishment_type_id, custom_star_deduction, reason } = req.body || {};
  if (!cadet_id || !punishment_type_id) {
    return res.status(400).json({ error: 'Укажите курсанта и тип взыскания' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const typeRes = await client.query(
      `SELECT default_star_deduction FROM punishment_types WHERE id = $1`,
      [punishment_type_id]
    );
    if (typeRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Тип взыскания не найден' });
    }
    const deduction = custom_star_deduction !== undefined
      ? Number(custom_star_deduction)
      : typeRes.rows[0].default_star_deduction;

    const { rows } = await client.query(
      `INSERT INTO punishments (cadet_id, punishment_type_id, custom_star_deduction, reason, issued_by, issued_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING id, cadet_id, punishment_type_id, custom_star_deduction, reason, issued_by`,
      [cadet_id, punishment_type_id, deduction, reason || null, req.user.sub]
    );

    if (deduction > 0) {
      await client.query(
        `INSERT INTO star_history (cadet_id, change_type, amount, reason, event_date, responsible_id, related_table, related_id)
         VALUES ($1, 'deduction', $2, $3, NOW(), $4, 'punishments', $5)`,
        [cadet_id, deduction, reason || `Взыскание: ${typeRes.rows[0].title}`, req.user.sub, rows[0].id]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ punishment: rows[0] });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('punishment create error:', err);
    res.status(500).json({ error: 'Ошибка создания взыскания' });
  } finally {
    client.release();
  }
}

async function remove(req, res) {
  if (req.user.role !== 'administrator') {
    return res.status(403).json({ error: 'Только администратор' });
  }
  const { id } = req.params;
  try {
    const { rowCount } = await pool.query('DELETE FROM punishments WHERE id = $1', [id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Взыскание не найдено' });
    res.json({ ok: true });
  } catch (err) {
    console.error('punishment delete error:', err);
    res.status(500).json({ error: 'Ошибка удаления взыскания' });
  }
}

module.exports = { types, list, create, remove };
