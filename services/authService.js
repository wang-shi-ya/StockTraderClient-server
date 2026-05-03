const pool = require('../config/db');
const { hashPassword, generateSalt, verifyPassword } = require('../utils/password');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'stock_trader_jwt_secret_key_2026';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

const authService = {
  async login(username, password, ip = '0.0.0.0') {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        'SELECT password_hash, COALESCE(salt, "") AS salt, COALESCE(status, "正常") as status FROM users WHERE username = ?',
        [username.trim()]
      );

      if (rows.length === 0) {
        return { success: false, message: '用户名或密码错误，请先注册' };
      }

      const user = rows[0];
      if (user.status === '冻结' || user.status === '已冻结' || user.status.toLowerCase() === 'frozen') {
        return { success: false, message: '账号已被冻结，无法登录' };
      }

      const storedHash = user.password_hash;
      const salt = user.salt || '';

      if (!verifyPassword(password, salt, storedHash)) {
        return { success: false, message: '用户名或密码错误' };
      }

      // Add system log
      await conn.query(
        'INSERT INTO system_logs (operator, operation_type, ip_address) VALUES (?, ?, ?)',
        [username.trim(), '用户登录', ip]
      );

      // Update last login time
      await conn.query(
        'UPDATE users SET last_login_time = CURRENT_TIMESTAMP WHERE username = ?',
        [username.trim()]
      );

      const token = jwt.sign({ username: username.trim() }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

      return { success: true, message: '登录成功', token, username: username.trim() };
    } finally {
      conn.release();
    }
  },

  async register(username, password, realName, email, phone, idCard, address) {
    const u = username.trim();
    if (u.length < 3 || password.length < 6) {
      return { success: false, message: '注册失败：用户名>=3且密码>=6' };
    }

    if (!realName || !realName.trim()) {
      return { success: false, message: '注册失败：请输入真实姓名' };
    }
    if (!email || !email.trim()) {
      return { success: false, message: '注册失败：请输入邮箱' };
    }
    if (!phone || !phone.trim()) {
      return { success: false, message: '注册失败：请输入手机号' };
    }
    if (!idCard || !idCard.trim()) {
      return { success: false, message: '注册失败：请输入身份证号' };
    }

    const salt = generateSalt();
    const passwordHash = hashPassword(password, salt);

    const conn = await pool.getConnection();
    try {
      await conn.query(
        'INSERT INTO users (username, password_hash, salt) VALUES (?, ?, ?)',
        [u, passwordHash, salt]
      );

      await conn.query(
        'UPDATE users SET real_name = ?, email = ?, phone = ?, id_card = ?, address = ?, status = ? WHERE username = ?',
        [realName.trim(), email.trim(), phone.trim(), idCard.trim(), (address || '').trim(), '正常', u]
      );

      return { success: true, message: '注册成功' };
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return { success: false, message: '注册失败：用户名已存在' };
      }
      console.error('Register error:', err);
      return { success: false, message: '注册失败：' + err.message };
    } finally {
      conn.release();
    }
  },

  async logout(username, ip = '0.0.0.0') {
    const conn = await pool.getConnection();
    try {
      await conn.query(
        'INSERT INTO system_logs (operator, operation_type, ip_address) VALUES (?, ?, ?)',
        [username, '用户登出', ip]
      );
      return { success: true, message: '已退出登录' };
    } finally {
      conn.release();
    }
  },

  async checkAccountStatus(username) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        'SELECT COALESCE(status, "正常") as status FROM users WHERE username = ?',
        [username]
      );
      if (rows.length === 0) return { frozen: false };
      const status = rows[0].status;
      const frozen = status === '冻结' || status === '已冻结' || status.toLowerCase() === 'frozen';
      return { frozen, status };
    } finally {
      conn.release();
    }
  }
};

module.exports = authService;
