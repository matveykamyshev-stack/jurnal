const { pool } = require('../config/db');

async function overview(req, res) {
  try {
    const cadetFilter = req.user.role === 'cadet' ? ` AND c.id = ${req.user.cadet_id}` : '';

    const totalCadets = await pool.query(`SELECT COUNT(*) AS c FROM cadets`);
    const totalGrades = await pool.query(`SELECT COUNT(*) AS c FROM grades`);
    const avgGrade = await pool.query(
      `SELECT AVG(g.grade)::numeric(10,2) AS avg FROM grades g JOIN cadets c ON c.id = g.cadet_id WHERE 1=1 ${cadetFilter}`
    );
    const totalStars = await pool.query(
      `SELECT COALESCE(SUM(CASE WHEN change_type='accrual' THEN amount ELSE -amount END),0) AS bal
       FROM star_history ${cadetFilter ? 'WHERE 1=1 ' + cadetFilter.replace('AND c.id', 'AND cadet_id') : ''}`
    );
    const punishmentsCount = await pool.query(`SELECT COUNT(*) AS c FROM punishments`);
    const rewardsCount = await pool.query(`SELECT COUNT(*) AS c FROM reward_exchanges`);

    res.json({
      total_cadets: Number(totalCadets.rows[0].c),
      total_grades: Number(totalGrades.rows[0].c),
      avg_grade: avgGrade.rows[0].avg ? Number(avgGrade.rows[0].avg) : 0,
      total_stars_balance: Number(totalStars.rows[0].bal || 0),
      punishments_count: Number(punishmentsCount.rows[0].c),
      rewards_exchanges: Number(rewardsCount.rows[0].c),
    });
  } catch (err) {
    console.error('stats overview error:', err);
    res.status(500).json({ error: 'Ошибка статистики' });
  }
}

async function starsHistory(req, res) {
  try {
    const { cadet_id, from, to } = req.query;
    if (req.user.role === 'cadet' && !req.user.cadet_id) {
      return res.json({ history: [] });
    }
    let sql = `
      SELECT sh.id, sh.cadet_id, c.full_name AS cadet_name, sh.change_type, sh.amount,
             sh.reason, sh.event_date, sh.responsible_id, u.username AS responsible_name,
             sh.related_table, sh.related_id
      FROM star_history sh
      JOIN cadets c ON c.id = sh.cadet_id
      LEFT JOIN users u ON u.id = sh.responsible_id
      WHERE 1=1
    `;
    const params = [];
    let i = 1;
    if (req.user.role === 'cadet') {
      sql += ` AND sh.cadet_id = $${i++}`;
      params.push(req.user.cadet_id);
    } else {
      if (cadet_id) { sql += ` AND sh.cadet_id = $${i++}`; params.push(cadet_id); }
    }
    if (from) { sql += ` AND sh.event_date >= $${i++}`; params.push(from); }
    if (to) { sql += ` AND sh.event_date <= $${i++}`; params.push(to); }
    sql += ` ORDER BY sh.event_date DESC LIMIT 200`;

    const { rows } = await pool.query(sql, params);
    res.json({ history: rows });
  } catch (err) {
    console.error('stars history error:', err);
    res.status(500).json({ error: 'Ошибка истории звёзд' });
  }
}

async function gradeStatsByGroup(req, res) {
  if (req.user.role === 'cadet') {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }
  try {
    const { rows } = await pool.query(
      `SELECT g.name AS group_name,
              AVG(gr.grade)::numeric(10,2) AS avg_grade,
              COUNT(*) AS grades_count
       FROM grades gr
       JOIN cadets c ON c.id = gr.cadet_id
       JOIN groups g ON g.id = c.group_id
       GROUP BY g.id, g.name
       ORDER BY g.name`
    );
    res.json({ by_group: rows });
  } catch (err) {
    console.error('grade stats by group error:', err);
    res.status(500).json({ error: 'Ошибка статистики по группам' });
  }
}

module.exports = { overview, starsHistory, gradeStatsByGroup };
