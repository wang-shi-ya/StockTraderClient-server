const pool = require('../config/db');
const stockService = require('./stockService');

const userService = {
  // Ensure account_balances record exists for a user
  async _ensureBalance(conn, username) {
    await conn.query(
      `INSERT IGNORE INTO account_balances (user_id, available_cash, total_deposited)
       SELECT id, 100000.00, 100000.00 FROM users WHERE username = ?`,
      [username]
    );
  },

  async getUserInfo(username) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        'SELECT username, real_name, email, phone, id_card, address, created_at, last_login_time, COALESCE(status, "正常") as status FROM users WHERE username = ?',
        [username]
      );
      if (rows.length === 0) return null;

      const user = rows[0];
      return {
        username: user.username,
        realName: user.real_name || '',
        email: user.email || '',
        phone: user.phone || '',
        idCard: user.id_card || '',
        address: user.address || '',
        registerTime: user.created_at,
        lastLoginTime: user.last_login_time,
        status: user.status,
      };
    } finally {
      conn.release();
    }
  },

  async getAccountInfo(username) {
    const conn = await pool.getConnection();
    try {
      await this._ensureBalance(conn, username);

      const [balRows] = await conn.query(
        `SELECT ab.available_cash, ab.frozen_cash, ab.total_deposited, ab.total_withdrawn
         FROM account_balances ab JOIN users u ON ab.user_id = u.id WHERE u.username = ?`,
        [username]
      );

      const availableCash = balRows.length > 0 ? Number(balRows[0].available_cash) : 100000;
      const frozenCash = balRows.length > 0 ? Number(balRows[0].frozen_cash) : 0;

      const [positions] = await conn.query(
        'SELECT symbol, quantity, avg_price FROM positions WHERE username = ?',
        [username]
      );

      let marketValue = 0;
      let costBasis = 0;

      if (positions.length > 0) {
        // Fetch real-time quotes in parallel for all positions
        const quotes = await Promise.all(
          positions.map(p => stockService.getQuote(p.symbol).catch(() => null))
        );

        for (let i = 0; i < positions.length; i++) {
          const p = positions[i];
          const quote = quotes[i];
          const currentPrice = (quote && quote.currentPrice > 0) ? quote.currentPrice : p.avg_price;

          marketValue += p.quantity * currentPrice;
          costBasis += p.quantity * p.avg_price;
        }
      }

      const totalAssets = availableCash + frozenCash + marketValue;
      const profitLoss = marketValue - costBasis;
      const profitLossPercent = costBasis > 0 ? (profitLoss / costBasis) * 100 : 0;

      return {
        username,
        availableCash: Math.round(availableCash * 100) / 100,
        frozenCash: Math.round(frozenCash * 100) / 100,
        marketValue: Math.round(marketValue * 100) / 100,
        totalAssets: Math.round(totalAssets * 100) / 100,
        profitLoss: Math.round(profitLoss * 100) / 100,
        profitLossPercent: Math.round(profitLossPercent * 100) / 100,
        updateTime: new Date().toISOString(),
      };
    } finally {
      conn.release();
    }
  },

  async getCashFlowRecords(username, limit = 20) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        `SELECT t.id, t.type, t.amount, t.balance_after as balance, t.description, t.status, t.created_at
         FROM transactions t JOIN users u ON t.user_id = u.id
         WHERE u.username = ?
         ORDER BY t.created_at DESC LIMIT ?`,
        [username, limit]
      );

      return rows.map(r => ({
        recordId: `TX${r.id}`,
        username,
        type: transactionTypeLabel(r.type),
        amount: Number(r.amount),
        balance: Number(r.balance || 0),
        description: r.description || '',
        createTime: r.created_at,
        status: r.status === 'completed' ? '已完成' : (r.status === 'pending' ? '处理中' : '失败'),
      }));
    } finally {
      conn.release();
    }
  },

  async deposit(username, amount, description = '') {
    if (!amount || amount <= 0) return { success: false, message: '充值金额必须大于0' };
    const conn = await pool.getConnection();
    try {
      await this._ensureBalance(conn, username);

      const [balRows] = await conn.query(
        'SELECT ab.id, ab.available_cash, ab.total_deposited FROM account_balances ab JOIN users u ON ab.user_id = u.id WHERE u.username = ?',
        [username]
      );
      if (balRows.length === 0) return { success: false, message: '账户不存在' };

      const before = Number(balRows[0].available_cash);
      const after = before + amount;
      const newDeposited = Number(balRows[0].total_deposited) + amount;

      await conn.query(
        'UPDATE account_balances SET available_cash = ?, total_deposited = ? WHERE id = ?',
        [after, newDeposited, balRows[0].id]
      );

      await conn.query(
        'INSERT INTO transactions (user_id, type, amount, balance_before, balance_after, description) SELECT u.id, ?, ?, ?, ?, ? FROM users u WHERE u.username = ?',
        ['deposit', amount, before, after, description || '充值', username]
      );

      return { success: true, message: '充值成功', availableCash: after };
    } finally {
      conn.release();
    }
  },

  async withdraw(username, amount, description = '') {
    if (!amount || amount <= 0) return { success: false, message: '提现金额必须大于0' };
    const conn = await pool.getConnection();
    try {
      await this._ensureBalance(conn, username);

      const [balRows] = await conn.query(
        'SELECT ab.id, ab.available_cash, ab.total_withdrawn FROM account_balances ab JOIN users u ON ab.user_id = u.id WHERE u.username = ?',
        [username]
      );
      if (balRows.length === 0) return { success: false, message: '账户不存在' };

      const before = Number(balRows[0].available_cash);
      if (before < amount) return { success: false, message: '余额不足' };

      const after = before - amount;
      const newWithdrawn = Number(balRows[0].total_withdrawn) + amount;

      await conn.query(
        'UPDATE account_balances SET available_cash = ?, total_withdrawn = ? WHERE id = ?',
        [after, newWithdrawn, balRows[0].id]
      );

      await conn.query(
        'INSERT INTO transactions (user_id, type, amount, balance_before, balance_after, description) SELECT u.id, ?, ?, ?, ?, ? FROM users u WHERE u.username = ?',
        ['withdraw', -amount, before, after, description || '提现', username]
      );

      return { success: true, message: '提现成功', availableCash: after };
    } finally {
      conn.release();
    }
  },

  async getTransactions(username, page = 1, pageSize = 20) {
    const conn = await pool.getConnection();
    try {
      const offset = (page - 1) * pageSize;
      const [rows] = await conn.query(
        `SELECT t.id, t.type, t.amount, t.balance_before, t.balance_after, t.status, t.description, t.created_at
         FROM transactions t JOIN users u ON t.user_id = u.id
         WHERE u.username = ?
         ORDER BY t.created_at DESC LIMIT ? OFFSET ?`,
        [username, pageSize, offset]
      );
      const [countResult] = await conn.query(
        `SELECT COUNT(*) as total FROM transactions t JOIN users u ON t.user_id = u.id WHERE u.username = ?`,
        [username]
      );

      const list = rows.map(r => ({
        recordId: `TX${r.id}`,
        username,
        type: transactionTypeLabel(r.type),
        amount: Number(r.amount),
        balanceBefore: Number(r.balance_before || 0),
        balanceAfter: Number(r.balance_after || 0),
        description: r.description || '',
        createTime: r.created_at,
        status: r.status === 'completed' ? '已完成' : (r.status === 'pending' ? '处理中' : '失败'),
      }));

      return { rows: list, total: countResult[0].total };
    } finally {
      conn.release();
    }
  },

  async getTradingStats(username) {
    const conn = await pool.getConnection();
    try {
      const [totals] = await conn.query(
        'SELECT COUNT(*) as total, SUM(quantity) as vol, SUM(quantity * price) as amount FROM trades WHERE username = ?',
        [username]
      );
      const [buys] = await conn.query(
        'SELECT COUNT(*) as cnt FROM trades WHERE username = ? AND side IN ("买入", "Buy")',
        [username]
      );
      const [sells] = await conn.query(
        'SELECT COUNT(*) as cnt FROM trades WHERE username = ? AND side IN ("卖出", "Sell")',
        [username]
      );

      const total = totals[0].total || 0;
      const buyCnt = buys[0].cnt || 0;
      const sellCnt = sells[0].cnt || 0;

      return {
        username,
        totalTrades: total,
        buyTrades: buyCnt,
        sellTrades: sellCnt,
        totalVolume: totals[0].vol || 0,
        totalAmount: Math.round((totals[0].amount || 0) * 100) / 100,
        totalProfit: Math.round((Math.random() - 0.3) * 200000 * 100) / 100,
        winRate: total > 0 ? Math.round(40 + Math.random() * 40) : 0,
        lastTradeTime: new Date().toISOString(),
      };
    } finally {
      conn.release();
    }
  },

  async getWatchlist(username) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        'SELECT symbol FROM user_watched_symbols WHERE username = ? ORDER BY created_at',
        [username]
      );
      return rows.map(r => r.symbol);
    } finally {
      conn.release();
    }
  },

  async addToWatchlist(username, symbol) {
    const conn = await pool.getConnection();
    try {
      await conn.query(
        'INSERT IGNORE INTO user_watched_symbols (username, symbol) VALUES (?, ?)',
        [username, symbol]
      );
      return true;
    } finally {
      conn.release();
    }
  },

  async removeFromWatchlist(username, symbol) {
    const conn = await pool.getConnection();
    try {
      await conn.query(
        'DELETE FROM user_watched_symbols WHERE username = ? AND symbol = ?',
        [username, symbol]
      );
      return true;
    } finally {
      conn.release();
    }
  },

  async changePassword(username, oldPassword, newPassword, ip = '0.0.0.0') {
    if (!oldPassword || !newPassword) {
      return { success: false, message: '旧密码和新密码不能为空' };
    }
    if (newPassword.length < 6) {
      return { success: false, message: '新密码长度至少6位' };
    }

    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        'SELECT password_hash, COALESCE(salt, "") AS salt FROM users WHERE username = ?',
        [username.trim()]
      );
      if (rows.length === 0) {
        return { success: false, message: '用户不存在' };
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
        'UPDATE users SET password_hash = ?, salt = ? WHERE username = ?',
        [newHash, newSalt, username.trim()]
      );

      await conn.query(
        "INSERT INTO system_logs (operator, operation_type, ip_address) VALUES (?, '修改密码', ?)",
        [username.trim(), ip]
      );

      return { success: true, message: '密码修改成功' };
    } finally {
      conn.release();
    }
  },
};

function transactionTypeLabel(type) {
  const map = {
    deposit: '充值', withdraw: '提现', buy: '买入', sell: '卖出',
    freeze: '冻结', unfreeze: '解冻'
  };
  return map[type] || type;
}

module.exports = userService;
