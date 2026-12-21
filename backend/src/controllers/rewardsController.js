const { pool } = require('../config/db');

async function catalog(req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT id, title, description, cost_stars, is_active, created_at
       FROM rewards_catalog
       ORDER BY cost_stars ASC, title`
    );
    res.json({ rewards: rows });
  } catch (err) {
    console.error('rewards catalog error:', err);
    res.status(500).json({ error: 'Ошибка каталога поощрений' });
  }
}

async function create(req, res) {
  if (!['senior_group', 'administrator'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }
  const { title, description, cost_stars, is_active } = req.body || {};
  if (!title) return res.status(400).json({ error: 'Укажите название поощрения' });
  try {
    const { rows } = await pool.query(
      `INSERT INTO rewards_catalog (title, description, cost_stars, is_active, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id, title, description, cost_stars, is_active`,
      [title, description || null, Number(cost_stars) || 0, is_active !== false]
    );
    res.status(201).json({ reward: rows[0] });
  } catch (err) {
    console.error('reward create error:', err);
    res.status(500).json({ error: 'Ошибка создания поощрения' });
  }
}

async function update(req, res) {
  if (!['senior_group', 'administrator'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }
  const { id } = req.params;
  const { title, description, cost_stars, is_active } = req.body || {};
  try {
    const sets = [];
    const params = [];
    let i = 1;
    if (title !== undefined) { sets.push(`title = $${i++}`); params.push(title); }
    if (description !== undefined) { sets.push(`description = $${i++}`); params.push(description); }
    if (cost_stars !== undefined) { sets.push(`cost_stars = $${i++}`); params.push(Number(cost_stars)); }
    if (is_active !== undefined) { sets.push(`is_active = $${i++}`); params.push(is_active); }
    if (sets.length === 1) return res.status(400).json({ error: 'Нет полей для обновления' });
    params.push(id);

    const { rows } = await pool.query(
      `UPDATE rewards_catalog SET ${sets.join(', ')} WHERE id = $${i} RETURNING *`,
      params
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Поощрение не найдено' });
    res.json({ reward: rows[0] });
  } catch (err) {
    console.error('reward update error:', err);
    res.status(500).json({ error: 'Ошибка обновления поощрения' });
  }
}

async function remove(req, res) {
  if (req.user.role !== 'administrator') {
    return res.status(403).json({ error: 'Только администратор' });
  }
  const { id } = req.params;
  try {
    const { rowCount } = await pool.query('DELETE FROM rewards_catalog WHERE id = $1', [id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Поощрение не найдено' });
    res.json({ ok: true });
  } catch (err) {
    console.error('reward delete error:', err);
    res.status(500).json({ error: 'Ошибка удаления поощрения' });
  }
}

/**
 * POST /rewards/exchange
 * Обмен звёзд на поощрение (доступно и курсанту на себя, и старшей группе/админу на любого).
 */
async function exchange(req, res) {
  const { reward_id, cadet_id } = req.body || {};
  if (!reward_id) return res.status(400).json({ error: 'Укажите поощрение' });

  const targetCadetId = cadet_id || req.user.cadet_id;
  if (!targetCadetId) return res.status(400).json({ error: 'Курсант не определён' });

  // Курсант может обменивать только на себя
  if (req.user.role === 'cadet' && Number(targetCadetId) !== Number(req.user.cadet_id)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const rewardRes = await client.query(
      `SELECT id, title, cost_stars, is_active FROM rewards_catalog WHERE id = $1 FOR UPDATE`,
      [reward_id]
    );
    if (rewardRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Поощрение не найдено' });
    }
    const reward = rewardRes.rows[0];
    if (!reward.is_active) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Поощрение недоступно' });
    }

    // Текущий баланс звёзд
    const balRes = await client.query(
      `SELECT COALESCE(SUM(CASE WHEN change_type = 'accrual' THEN amount ELSE -amount END), 0) AS balance
       FROM star_history WHERE cadet_id = $1`,
      [targetCadetId]
    );
    const balance = Number(balRes.rows[0].balance || 0);

    if (balance < reward.cost_stars) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Недостаточно звёзд' });
    }

    const exch = await client.query(
      `INSERT INTO reward_exchanges (cadet_id, reward_id, stars_spent, exchanged_by, exchanged_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id, cadet_id, reward_id, stars_spent, exchanged_at`,
      [targetCadetId, reward_id, reward.cost_stars, req.user.sub]
    );

    await client.query(
      `INSERT INTO star_history (cadet_id, change_type, amount, reason, event_date, responsible_id, related_table, related_id)
       VALUES ($1, 'deduction', $2, $3, NOW(), $4, 'reward_exchanges', $5)`,
      [targetCadetId, reward.cost_stars, `Обмен на поощрение: ${reward.title}`, req.user.sub, exch.rows[0].id]
    );

    await client.query('COMMIT');
    res.json({ exchange: exch.rows[0], reward });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('reward exchange error:', err);
    res.status(500).json({ error: 'Ошибка обмена звёзд' });
  } finally {
    client.release();
  }
}

async function exchanges(req, res) {
  try {
    const { cadet_id } = req.query;
    let sql = `
      SELECT re.id, re.cadet_id, c.full_name AS cadet_name, re.reward_id,
             rc.title AS reward_title, re.stars_spent, re.exchanged_by,
             u.username AS exchanged_by_name, re.exchanged_at
      FROM reward_exchanges re
      JOIN cadets c ON c.id = re.cadet_id
      JOIN rewards_catalog rc ON rc.id = re.reward_id
      LEFT JOIN users u ON u.id = re.exchanged_by
      WHERE 1=1
    `;
    const params = [];
    let i = 1;
    if (cadet_id) { sql += ` AND re.cadet_id = $${i++}`; params.push(cadet_id); }
    sql += ` ORDER BY re.exchanged_at DESC`;
    const { rows } = await pool.query(sql, params);
    res.json({ exchanges: rows });
  } catch (err) {
    console.error('exchanges list error:', err);
    res.status(500).json({ error: 'Ошибка загрузки обменов' });
  }
}

module.exports = { catalog, create, update, remove, exchange, exchanges };
