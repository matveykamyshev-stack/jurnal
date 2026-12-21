const { Pool } = require('pg');

const sslMode = process.env.DB_SSL_MODE || 'disable';

const poolConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'cadets_journal',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
};

// Supabase требует SSL подключение
if (sslMode === 'require') {
  poolConfig.ssl = { rejectUnauthorized: false };
}

const pool = new Pool(poolConfig);

pool.on('connect', () => {
  // optionally log connection
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL idle client error', err);
});

module.exports = { pool };
