const jwt = require('jsonwebtoken');

function generateToken(user) {
  const payload = {
    sub: user.id,
    username: user.username,
    role: user.role,
    group_id: user.group_id,
    cadet_id: user.cadet_id,
  };
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  });
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({ error: 'Требуется авторизация' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Неверный или истёкший токен' });
    }
    req.user = user;
    next();
  });
}

module.exports = { authenticateToken, generateToken };
