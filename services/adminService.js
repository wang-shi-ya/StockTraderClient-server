const pool = require('../config/db');
const { hashPassword, generateSalt, verifyPassword } = require('../utils/password');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'stock_trader_jwt_secret_key_2026';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

const adminService = {
  // ---- Auth ----
  async login(username, password) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        'SELECT password_hash, COALESCE(salt, "") AS salt, status, real_name FROM admin WHERE username = ?',
        [username.trim()]
      );
      if (rows.length === 0) {
        return { success: false, message: '用户名或密码错误' };
      }
      const admin = rows[0];
      if (admin.status === '冻结') {
        return { success: false, message: '账号已被冻结' };
      }

      const storedHash = admin.password_hash;
      const salt = admin.salt || '';

      // Legacy plaintext check
      if (!salt && storedHash === password) {
        // Upgrade to hashed
        const newSalt = generateSalt();
        const newHash = hashPassword(password, newSalt);
        await conn.query('UPDATE admin SET password_hash = ?, salt = ? WHERE username = ?',
          [newHash, newSalt, username.trim()]);
      } else if (!verifyPassword(password, salt, storedHash)) {
        return { success: false, message: '用户名或密码错误' };
      }

      await conn.query('UPDATE admin SET last_login_time = CURRENT_TIMESTAMP WHERE username = ?',
        [username.trim()]);

      const token = jwt.sign({ username: username.trim(), role: 'admin' }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
      return { success: true, token, username: username.trim(), realName: admin.real_name || '' };
    } finally {
      conn.release();
    }
  },

  async register(username, password, realName, email, phone, inviteCode) {
    const expectedHash = 'ad4ede194ffd1e8711b59ae9aba74cbd3b32bf41cff64ed2e1cd368bc71f0563';
    const codeHash = require('crypto').createHash('sha256').update(inviteCode || '').digest('hex');
    if (codeHash !== expectedHash) {
      return { success: false, message: '邀请码错误' };
    }
    const salt = generateSalt();
    const passwordHash = hashPassword(password, salt);
    const conn = await pool.getConnection();
    try {
      await conn.query(
        'INSERT INTO admin (username, password_hash, salt, real_name, email, phone, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [username.trim(), passwordHash, salt, realName.trim(), email.trim(), phone.trim(), '正常']
      );
      return { success: true, message: '注册成功' };
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') return { success: false, message: '用户名已存在' };
      throw err;
    } finally {
      conn.release();
    }
  },

  // ---- Statistics ----
  async getStatistics() {
    const conn = await pool.getConnection();
    try {
      const [cc] = await conn.query('SELECT COUNT(*) as cnt FROM companies');
      const [sc] = await conn.query('SELECT COUNT(*) as cnt FROM stocks');
      const [uc] = await conn.query('SELECT COUNT(*) as cnt FROM users');
      const [ac] = await conn.query('SELECT COUNT(*) as cnt FROM announcements');
      return {
        companyCount: cc[0].cnt, stockCount: sc[0].cnt,
        userCount: uc[0].cnt, announcementCount: ac[0].cnt,
      };
    } finally {
      conn.release();
    }
  },

  // ---- System Logs ----
  async getSystemLogs(page = 1, pageSize = 10, operatorName = '', startDate = '', endDate = '') {
    const conn = await pool.getConnection();
    try {
      const offset = (page - 1) * pageSize;
      let query = 'SELECT id, operator, operation_type, operation_time, ip_address FROM system_logs WHERE 1=1';
      const params = [];
      if (operatorName) { query += ' AND operator LIKE ?'; params.push(`%${operatorName}%`); }
      if (startDate) { query += ' AND operation_time >= ?'; params.push(startDate); }
      if (endDate) { query += ' AND operation_time < ?'; params.push(endDate); }
      query += ' ORDER BY operation_time DESC LIMIT ? OFFSET ?';
      params.push(pageSize, offset);

      let countQuery = 'SELECT COUNT(*) as total FROM system_logs WHERE 1=1';
      const countParams = [];
      if (operatorName) { countQuery += ' AND operator LIKE ?'; countParams.push(`%${operatorName}%`); }
      if (startDate) { countQuery += ' AND operation_time >= ?'; countParams.push(startDate); }
      if (endDate) { countQuery += ' AND operation_time < ?'; countParams.push(endDate); }

      const [rows] = await conn.query(query, params);
      const [countResult] = await conn.query(countQuery, countParams);
      return { rows, total: countResult[0].total };
    } finally {
      conn.release();
    }
  },

  async addSystemLog(operator, operationType, ipAddress = '') {
    const conn = await pool.getConnection();
    try {
      await conn.query('INSERT INTO system_logs (operator, operation_type, ip_address) VALUES (?, ?, ?)',
        [operator, operationType, ipAddress]);
    } finally {
      conn.release();
    }
  },

  // ---- Companies ----
  async getCompanies(page = 1, pageSize = 10, name = '', symbol = '', industry = '') {
    const conn = await pool.getConnection();
    try {
      const offset = (page - 1) * pageSize;
      let where = 'WHERE 1=1';
      const params = [];
      if (name) { where += ' AND name LIKE ?'; params.push(`%${name}%`); }
      if (symbol) { where += ' AND symbol LIKE ?'; params.push(`%${symbol}%`); }
      if (industry && industry !== '全部行业') { where += ' AND industry = ?'; params.push(industry); }

      const [rows] = await conn.query(
        `SELECT id, symbol, name, industry, sector, market_cap, pe, pb FROM companies ${where} ORDER BY id LIMIT ? OFFSET ?`,
        [...params, pageSize, offset]
      );
      const [countResult] = await conn.query(`SELECT COUNT(*) as total FROM companies ${where}`, params);

      return { rows, total: countResult[0].total };
    } finally {
      conn.release();
    }
  },

  async getCompanyById(id) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        'SELECT id, symbol, name, industry, sector, market_cap, pe, pb, total_shares, circulating_shares, circulating_cap, roe, revenue, net_profit, report_date FROM companies WHERE id = ?', [id]
      );
      return rows[0] || null;
    } finally {
      conn.release();
    }
  },

  async addCompany(data) {
    const conn = await pool.getConnection();
    try {
      await conn.query(
        `INSERT INTO companies (symbol, name, industry, sector, market_cap, pe, pb)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [data.symbol, data.name, data.industry || '', data.sector || '', data.market_cap || 0, data.pe || 0, data.pb || 0]
      );
      return { success: true };
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') return { success: false, message: '股票代码已存在' };
      throw err;
    } finally {
      conn.release();
    }
  },

  async updateCompany(id, data) {
    const conn = await pool.getConnection();
    try {
      await conn.query(
        `UPDATE companies SET symbol=?, name=?, industry=?, sector=?, market_cap=?, pe=?, pb=? WHERE id=?`,
        [data.symbol, data.name, data.industry || '', data.sector || '', data.market_cap || 0, data.pe || 0, data.pb || 0, id]
      );
      return { success: true };
    } finally {
      conn.release();
    }
  },

  async deleteCompany(id) {
    const conn = await pool.getConnection();
    try {
      await conn.query('DELETE FROM companies WHERE id = ?', [id]);
      return { success: true };
    } finally {
      conn.release();
    }
  },

  async getIndustries() {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        "SELECT DISTINCT industry FROM companies WHERE industry IS NOT NULL AND industry != '' ORDER BY industry"
      );
      return rows.map(r => r.industry);
    } finally {
      conn.release();
    }
  },

  // ---- Stocks ----
  async getStocks(page = 1, pageSize = 10, symbol = '', name = '') {
    const conn = await pool.getConnection();
    try {
      const offset = (page - 1) * pageSize;
      let where = 'WHERE 1=1';
      const params = [];
      if (symbol) { where += ' AND symbol LIKE ?'; params.push(`%${symbol}%`); }
      if (name) { where += ' AND name LIKE ?'; params.push(`%${name}%`); }

      const [rows] = await conn.query(
        `SELECT id, symbol, name, updated_at FROM stocks ${where} ORDER BY id LIMIT ? OFFSET ?`,
        [...params, pageSize, offset]
      );
      const [countResult] = await conn.query(`SELECT COUNT(*) as total FROM stocks ${where}`, params);
      return { rows, total: countResult[0].total };
    } finally {
      conn.release();
    }
  },

  async addStock(data) {
    const conn = await pool.getConnection();
    try {
      await conn.query('INSERT INTO stocks (symbol, name) VALUES (?, ?)', [data.symbol, data.name]);
      return { success: true };
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') return { success: false, message: '股票代码已存在' };
      throw err;
    } finally {
      conn.release();
    }
  },

  async updateStock(id, data) {
    const conn = await pool.getConnection();
    try {
      await conn.query('UPDATE stocks SET symbol=?, name=? WHERE id=?', [data.symbol, data.name, id]);
      return { success: true };
    } finally {
      conn.release();
    }
  },

  async deleteStock(id) {
    const conn = await pool.getConnection();
    try {
      await conn.query('DELETE FROM stocks WHERE id = ?', [id]);
      return { success: true };
    } finally {
      conn.release();
    }
  },

  async getStockById(id) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query('SELECT id, symbol, name, updated_at FROM stocks WHERE id = ?', [id]);
      return rows[0] || null;
    } finally {
      conn.release();
    }
  },

  // ---- Users ----
  async getUsers(page = 1, pageSize = 10, username = '', realName = '') {
    const conn = await pool.getConnection();
    try {
      const offset = (page - 1) * pageSize;
      let where = 'WHERE 1=1';
      const params = [];
      if (username) { where += ' AND username LIKE ?'; params.push(`%${username}%`); }
      if (realName) { where += ' AND real_name LIKE ?'; params.push(`%${realName}%`); }

      const [rows] = await conn.query(
        `SELECT id, username, real_name, email, phone, created_at, last_login_time, status FROM users ${where} ORDER BY id LIMIT ? OFFSET ?`,
        [...params, pageSize, offset]
      );
      const [countResult] = await conn.query(`SELECT COUNT(*) as total FROM users ${where}`, params);
      return { rows, total: countResult[0].total };
    } finally {
      conn.release();
    }
  },

  async getUserById(id) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        'SELECT id, username, real_name, email, phone, id_card, address, created_at, last_login_time, status FROM users WHERE id = ?', [id]
      );
      return rows[0] || null;
    } finally {
      conn.release();
    }
  },

  async updateUserStatus(id, status) {
    const conn = await pool.getConnection();
    try {
      await conn.query('UPDATE users SET status = ? WHERE id = ?', [status, id]);
      return { success: true };
    } finally {
      conn.release();
    }
  },

  // ---- Admins ----
  async getAdmins(page = 1, pageSize = 10, username = '', realName = '') {
    const conn = await pool.getConnection();
    try {
      const offset = (page - 1) * pageSize;
      let where = 'WHERE 1=1';
      const params = [];
      if (username) { where += ' AND username LIKE ?'; params.push(`%${username}%`); }
      if (realName) { where += ' AND real_name LIKE ?'; params.push(`%${realName}%`); }

      const [rows] = await conn.query(
        `SELECT id, username, real_name, email, phone, created_at, last_login_time, status FROM admin ${where} ORDER BY id LIMIT ? OFFSET ?`,
        [...params, pageSize, offset]
      );
      const [countResult] = await conn.query(`SELECT COUNT(*) as total FROM admin ${where}`, params);
      return { rows, total: countResult[0].total };
    } finally {
      conn.release();
    }
  },

  async getAdminById(id) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        'SELECT id, username, real_name, email, phone, created_at, last_login_time, status FROM admin WHERE id = ?', [id]
      );
      return rows[0] || null;
    } finally {
      conn.release();
    }
  },

  async getAdminByUsername(username) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        'SELECT id, username, real_name, gender, email, phone, created_at, last_login_time, status FROM admin WHERE username = ?', [username.trim()]
      );
      return rows[0] || null;
    } finally {
      conn.release();
    }
  },

  async updateAdminProfile(username, data) {
    const conn = await pool.getConnection();
    try {
      const fields = [];
      const params = [];
      if (data.realName !== undefined) { fields.push('real_name = ?'); params.push(data.realName.trim()); }
      if (data.gender !== undefined) { fields.push('gender = ?'); params.push(data.gender.trim()); }
      if (data.email !== undefined) { fields.push('email = ?'); params.push(data.email.trim()); }
      if (data.phone !== undefined) { fields.push('phone = ?'); params.push(data.phone.trim()); }
      if (fields.length === 0) return { success: false, message: '没有要更新的字段' };
      params.push(username.trim());
      await conn.query(`UPDATE admin SET ${fields.join(', ')} WHERE username = ?`, params);
      return { success: true };
    } finally {
      conn.release();
    }
  },

  // ---- Announcements ----
  async getAnnouncements(page = 1, pageSize = 10, title = '', companyId = null) {
    const conn = await pool.getConnection();
    try {
      const offset = (page - 1) * pageSize;
      let where = 'WHERE 1=1';
      const params = [];
      if (title) { where += ' AND a.title LIKE ?'; params.push(`%${title}%`); }
      if (companyId) { where += ' AND a.company_id = ?'; params.push(companyId); }

      const [rows] = await conn.query(
        `SELECT a.id, a.company_id, a.title, a.content, a.status, a.created_at, c.name as company_name,
                (SELECT COUNT(*) FROM announcement_images WHERE announcement_id = a.id) as image_count
         FROM announcements a LEFT JOIN companies c ON a.company_id = c.id
         ${where} ORDER BY a.created_at DESC LIMIT ? OFFSET ?`,
        [...params, pageSize, offset]
      );
      const [countResult] = await conn.query(
        `SELECT COUNT(*) as total FROM announcements a ${where.replace(/a\./g, '')}`, params
      );
      return { rows, total: countResult[0].total };
    } finally {
      conn.release();
    }
  },

  async getAnnouncementById(id) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        `SELECT a.id, a.company_id, a.title, a.content, a.status, a.created_at, c.name as company_name
         FROM announcements a LEFT JOIN companies c ON a.company_id = c.id WHERE a.id = ?`, [id]
      );
      if (!rows[0]) return null;
      // Load images (include base64 data for admin detail view)
      const [images] = await conn.query(
        'SELECT id, filename, mime_type, image_data FROM announcement_images WHERE announcement_id = ?', [id]
      );
      const imagesWithData = images.map(img => ({
        id: img.id,
        filename: img.filename,
        mime_type: img.mime_type,
        image_data: img.image_data ? img.image_data.toString('base64') : null
      }));
      return { ...rows[0], images: imagesWithData };
    } finally {
      conn.release();
    }
  },

  async addAnnouncement(data) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      // Insert announcement
      const [result] = await conn.query(
        'INSERT INTO announcements (company_id, title, content, status, created_at) VALUES (?, ?, ?, ?, NOW())',
        [data.company_id, data.title, data.content, data.status || '已发布']
      );
      const announcementId = result.insertId;

      // Insert images if provided
      let images = data.images;
      // Admin client sends a single Base64 string; normalize to array
      if (images && !Array.isArray(images)) {
        images = [{ data: images, filename: 'image.jpg', mimeType: 'image/jpeg' }];
      }
      if (images && Array.isArray(images) && images.length > 0) {
        for (const img of images) {
          if (img.data) {
            const binaryData = Buffer.from(img.data, 'base64');
            await conn.query(
              'INSERT INTO announcement_images (announcement_id, filename, mime_type, image_data) VALUES (?, ?, ?, ?)',
              [announcementId, img.filename || 'image.jpg', img.mimeType || 'image/jpeg', binaryData]
            );
          }
        }
      }

      await conn.commit();
      return { success: true, id: announcementId };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async updateAnnouncementStatus(id, status) {
    if (!['已发布', '待发布'].includes(status)) {
      return { success: false, message: '无效的公告状态' };
    }
    const conn = await pool.getConnection();
    try {
      await conn.query('UPDATE announcements SET status = ? WHERE id = ?', [status, id]);
      return { success: true };
    } finally {
      conn.release();
    }
  },

  async updateAnnouncement(id, data) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [rows] = await conn.query('SELECT status FROM announcements WHERE id = ?', [id]);
      if (rows.length === 0) {
        await conn.rollback();
        return { success: false, message: '公告不存在' };
      }
      if (rows[0].status !== '待发布') {
        await conn.rollback();
        return { success: false, message: '只有待发布状态的公告可以编辑' };
      }

      const fields = [];
      const params = [];
      if (data.title !== undefined) { fields.push('title = ?'); params.push(data.title); }
      if (data.content !== undefined) { fields.push('content = ?'); params.push(data.content); }
      if (data.status !== undefined) {
        if (!['已发布', '待发布'].includes(data.status)) {
          await conn.rollback();
          return { success: false, message: '无效的公告状态' };
        }
        fields.push('status = ?'); params.push(data.status);
      }
      if (fields.length > 0) {
        params.push(id);
        await conn.query(`UPDATE announcements SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, params);
      }

      // Update images if provided
      if (data.images !== undefined) {
        await conn.query('DELETE FROM announcement_images WHERE announcement_id = ?', [id]);
        let images = data.images;
        if (images && !Array.isArray(images)) {
          images = [{ data: images, filename: 'image.jpg', mimeType: 'image/jpeg' }];
        }
        if (images && Array.isArray(images) && images.length > 0) {
          for (const img of images) {
            if (img.data) {
              const binaryData = Buffer.from(img.data, 'base64');
              await conn.query(
                'INSERT INTO announcement_images (announcement_id, filename, mime_type, image_data) VALUES (?, ?, ?, ?)',
                [id, img.filename || 'image.jpg', img.mimeType || 'image/jpeg', binaryData]
              );
            }
          }
        }
      }

      await conn.commit();
      return { success: true };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async deleteAnnouncement(id) {
    const conn = await pool.getConnection();
    try {
      await conn.query('DELETE FROM announcements WHERE id = ?', [id]);
      return { success: true };
    } finally {
      conn.release();
    }
  },

  async getAllCompanies() {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query('SELECT id, name FROM companies ORDER BY name');
      return rows;
    } finally {
      conn.release();
    }
  },

  async getDashboard() {
    const conn = await pool.getConnection();
    try {
      const [industryRows] = await conn.query(
        "SELECT industry, COUNT(*) AS cnt FROM companies WHERE industry IS NOT NULL AND industry != '' GROUP BY industry ORDER BY cnt DESC"
      );
      const [userStatusRows] = await conn.query(
        'SELECT status, COUNT(*) AS cnt FROM users GROUP BY status'
      );
      const [newUsersTrend] = await conn.query(
        'SELECT DATE(created_at) AS date, COUNT(*) AS cnt FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 14 DAY) GROUP BY DATE(created_at) ORDER BY date'
      );
      const [announcementTrend] = await conn.query(
        'SELECT DATE(created_at) AS date, COUNT(*) AS cnt FROM announcements WHERE created_at >= DATE_SUB(NOW(), INTERVAL 14 DAY) GROUP BY DATE(created_at) ORDER BY date'
      );
      const [topStocks] = await conn.query(
        'SELECT symbol, COUNT(*) AS cnt, COALESCE(SUM(quantity * price), 0) AS total_amount FROM trades GROUP BY symbol ORDER BY cnt DESC LIMIT 10'
      );
      const [buySellRatio] = await conn.query(
        "SELECT side, COUNT(*) AS cnt FROM orders GROUP BY side"
      );

      return {
        industryDistribution: industryRows,
        userStatusDistribution: userStatusRows,
        newUsersTrend,
        announcementTrend,
        topTradedStocks: topStocks,
        buySellRatio,
      };
    } finally {
      conn.release();
    }
  },

  async changePassword(username, oldPassword, newPassword) {
    if (!oldPassword || !newPassword) {
      return { success: false, message: '旧密码和新密码不能为空' };
    }
    if (newPassword.length < 6) {
      return { success: false, message: '新密码长度至少6位' };
    }

    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        'SELECT password_hash, COALESCE(salt, "") AS salt FROM admin WHERE username = ?',
        [username.trim()]
      );
      if (rows.length === 0) {
        return { success: false, message: '管理员不存在' };
      }

      const { hashPassword, generateSalt, verifyPassword } = require('../utils/password');
      const storedHash = rows[0].password_hash;
      const salt = rows[0].salt || '';

      if (!verifyPassword(oldPassword, salt, storedHash)) {
        return { success: false, message: '原密码错误' };
      }

      const newSalt = generateSalt();
      const newHash = hashPassword(newPassword, newSalt);
      await conn.query(
        'UPDATE admin SET password_hash = ?, salt = ? WHERE username = ?',
        [newHash, newSalt, username.trim()]
      );

      return { success: true, message: '密码修改成功' };
    } finally {
      conn.release();
    }
  },
};

module.exports = adminService;
