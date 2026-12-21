const { pool } = require('../config/db');

async function auditLog(req, res, next) {
  const originalSend = res.send;
  res.send = function (body) {
    try {
      if (req.user && req.method !== 'GET' && res.statusCode < 400) {
        pool.query(
          `INSERT INTO action_log (user_id, action, entity_type, entity_id, details, created_at)
           VALUES ($1, $2, $3, $4, $5, NOW())`,
          [
            req.user.sub,
            `${req.method} ${req.route ? req.route.path : req.path}`,
            null,
            null,
            JSON.stringify({
              path: req.path,
              method: req.method,
              body: req.body && typeof req.body === 'object' ? req.body : undefined,
              status: res.statusCode,
            }),
          ]
        ).catch(() => {}); // аудит не должен ломать ответ
      }
    } catch (e) {
      // игнорируем ошибки аудита
    }
    return originalSend.call(this, body);
  };
  next();
}

module.exports = { auditLog };
