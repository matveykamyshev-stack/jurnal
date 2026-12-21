/**
 * Скрипт первичного сидирования вымышленных демо-данных.
 * Запуск: node seed.js  (после применения миграций 001_init_schema.sql)
 *
 * Генерирует надёжные bcrypt-хеши для тестовых учётных записей,
 * чтобы пароли не хранились открыто даже в файле миграции.
 */
const bcrypt = require('bcryptjs');
const { pool } = require('./src/config/db');

const SALT_ROUNDS = 10;
const DEFAULT_PASSWORD = 'Password123!';

const users = [
  { username: 'cadet1', role: 'cadet', group_id: 1, cadet_id: 1 },
  { username: 'cadet2', role: 'cadet', group_id: 1, cadet_id: 2 },
  { username: 'cadet3', role: 'cadet', group_id: 1, cadet_id: 3 },
  { username: 'cadet4', role: 'cadet', group_id: 1, cadet_id: 4 },
  { username: 'cadet5', role: 'cadet', group_id: 2, cadet_id: 5 },
  { username: 'cadet6', role: 'cadet', group_id: 2, cadet_id: 6 },
  { username: 'cadet7', role: 'cadet', group_id: 2, cadet_id: 7 },
  { username: 'cadet8', role: 'cadet', group_id: 3, cadet_id: 8 },
  { username: 'cadet9', role: 'cadet', group_id: 3, cadet_id: 9 },
  { username: 'cadet10', role: 'cadet', group_id: 3, cadet_id: 10 },
  { username: 'cadet11', role: 'cadet', group_id: 4, cadet_id: 11 },
  { username: 'senior1', role: 'senior_group', group_id: 1, cadet_id: null },
  { username: 'admin1', role: 'administrator', group_id: null, cadet_id: null },
];

async function main() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const hash = await bcrypt.hash(DEFAULT_PASSWORD, SALT_ROUNDS);
    for (const u of users) {
      await client.query(
        `UPDATE users SET password_hash = $1, is_active = TRUE WHERE username = $2`,
        [hash, u.username]
      );
    }
    await client.query('COMMIT');
    console.log(`Хеши паролей обновлены для ${users.length} тестовых учётных записей.`);
    console.log(`Пароль по умолчанию: ${DEFAULT_PASSWORD}`);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Ошибка сидирования:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main();
