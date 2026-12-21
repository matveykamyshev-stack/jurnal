const roles = ['cadet', 'senior_group', 'administrator'];
const roleRank = { cadet: 0, senior_group: 1, administrator: 2 };

function hasRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Требуется авторизация' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Недостаточно прав доступа' });
    }
    next();
  };
}

function minRole(minRoleName) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Требуется авторизация' });
    }
    if (!roleRank[req.user.role] || roleRank[req.user.role] < roleRank[minRoleName]) {
      return res.status(403).json({ error: 'Недостаточно прав доступа' });
    }
    next();
  };
}

module.exports = { hasRole, minRole, roles };
