require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { pool } = require('./config/db');
const { auditLog } = require('./middleware/audit');

const authRoutes = require('./routes/auth');
const cadetsRoutes = require('./routes/cadets');
const gradesRoutes = require('./routes/grades');
const tasksRoutes = require('./routes/tasks');
const rewardsRoutes = require('./routes/rewards');
const punishmentsRoutes = require('./routes/punishments');
const dutiesRoutes = require('./routes/duties');
const statsRoutes = require('./routes/stats');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));
app.use(express.json({ limit: '1mb' }));

// Проверка подключения к БД при старте
app.use(async (req, res, next) => {
  try {
    await pool.query('SELECT 1');
    next();
  } catch (err) {
    console.error('База данных недоступна:', err.message);
    res.status(503).json({ error: 'База данных недоступна' });
  }
});

app.use(auditLog);

// API маршруты
app.use('/api/auth', authRoutes);
app.use('/api/cadets', cadetsRoutes);
app.use('/api/grades', gradesRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/rewards', rewardsRoutes);
app.use('/api/punishments', punishmentsRoutes);
app.use('/api/duties', dutiesRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'connected' });
  } catch (err) {
    res.status(503).json({ status: 'error', db: 'disconnected' });
  }
});

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Маршрут не найден' });
});

// Обработка ошибок
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

app.listen(PORT, () => {
  console.log(`Сервер электронного журнала курсантов запущен на порту ${PORT}`);
});

module.exports = app;
