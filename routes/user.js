const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const userService = require('../services/userService');
const { authMiddleware } = require('../middleware/auth');
const { success, fail } = require('../utils/response');

// GET /api/user/info
router.get('/info', authMiddleware, async (req, res) => {
  try {
    const info = await userService.getUserInfo(req.user.username);
    if (!info) {
      return res.json(fail('用户信息不存在'));
    }
    res.json(success(info));
  } catch (err) {
    console.error('Get user info error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// GET /api/user/account
router.get('/account', authMiddleware, async (req, res) => {
  try {
    const account = await userService.getAccountInfo(req.user.username);
    res.json(success(account));
  } catch (err) {
    console.error('Get account info error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// GET /api/user/cash-flow
router.get('/cash-flow', authMiddleware, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 20;
    const records = await userService.getCashFlowRecords(req.user.username, limit);
    res.json(success(records));
  } catch (err) {
    console.error('Get cash flow error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// GET /api/user/trading-stats
router.get('/trading-stats', authMiddleware, async (req, res) => {
  try {
    const stats = await userService.getTradingStats(req.user.username);
    res.json(success(stats));
  } catch (err) {
    console.error('Get trading stats error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// GET /api/user/watchlist
router.get('/watchlist', authMiddleware, async (req, res) => {
  try {
    const symbols = await userService.getWatchlist(req.user.username);
    res.json(success(symbols));
  } catch (err) {
    console.error('Get watchlist error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// POST /api/user/watchlist/:symbol
router.post('/watchlist/:symbol', authMiddleware, async (req, res) => {
  try {
    await userService.addToWatchlist(req.user.username, req.params.symbol);
    res.json(success(null, '添加成功'));
  } catch (err) {
    console.error('Add watchlist error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// DELETE /api/user/watchlist/:symbol
router.delete('/watchlist/:symbol', authMiddleware, async (req, res) => {
  try {
    await userService.removeFromWatchlist(req.user.username, req.params.symbol);
    res.json(success(null, '移除成功'));
  } catch (err) {
    console.error('Remove watchlist error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// PUT /api/user/info
router.put('/info', authMiddleware, async (req, res) => {
  try {
    const { realName, email, phone, idCard, address, status } = req.body;
    await pool.query(
      'UPDATE users SET real_name=?, email=?, phone=?, id_card=?, address=?, status=? WHERE username=?',
      [realName || '', email || '', phone || '', idCard || '', address || '', status || '正常', req.user.username]
    );
    res.json(success(null, '更新成功'));
  } catch (err) {
    console.error('Update user info error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// POST /api/user/deposit
router.post('/deposit', authMiddleware, async (req, res) => {
  try {
    const { amount, description } = req.body;
    const result = await userService.deposit(req.user.username, Number(amount), description || '');
    if (result.success) {
      res.json(success({ availableCash: result.availableCash }, result.message));
    } else {
      res.json(fail(result.message));
    }
  } catch (err) {
    console.error('Deposit error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// POST /api/user/withdraw
router.post('/withdraw', authMiddleware, async (req, res) => {
  try {
    const { amount, description } = req.body;
    const result = await userService.withdraw(req.user.username, Number(amount), description || '');
    if (result.success) {
      res.json(success({ availableCash: result.availableCash }, result.message));
    } else {
      res.json(fail(result.message));
    }
  } catch (err) {
    console.error('Withdraw error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// GET /api/user/transactions
router.get('/transactions', authMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const pageSize = parseInt(req.query.pageSize, 10) || 20;
    const result = await userService.getTransactions(req.user.username, page, pageSize);
    res.json(success(result));
  } catch (err) {
    console.error('Get transactions error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// PUT /api/user/change-password
router.put('/change-password', authMiddleware, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const result = await userService.changePassword(req.user.username, oldPassword, newPassword, req.ip);
    if (result.success) {
      res.json(success(null, result.message));
    } else {
      res.json(fail(result.message));
    }
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

module.exports = router;
