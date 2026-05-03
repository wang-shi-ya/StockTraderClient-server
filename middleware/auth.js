const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'stock_trader_jwt_secret_key_2026';

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ code: -1, message: '未登录或登录已过期', data: null });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ code: -1, message: '登录已过期，请重新登录', data: null });
  }
}

function adminAuthMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ code: -1, message: '未登录或登录已过期', data: null });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'admin') {
      return res.status(403).json({ code: -1, message: '无管理员权限', data: null });
    }
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ code: -1, message: '登录已过期，请重新登录', data: null });
  }
}

module.exports = { authMiddleware, adminAuthMiddleware, JWT_SECRET };
