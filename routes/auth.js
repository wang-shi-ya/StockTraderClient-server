const express = require('express');
const router = express.Router();
const authService = require('../services/authService');
const { authMiddleware } = require('../middleware/auth');
const { success, fail } = require('../utils/response');

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.json(fail('用户名和密码不能为空'));
    }
    const result = await authService.login(username, password, req.ip);
    if (result.success) {
      res.json(success({ token: result.token, username: result.username }, result.message));
    } else {
      res.json(fail(result.message));
    }
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { username, password, realName, email, phone, idCard, address } = req.body;
    if (!username || !password) {
      return res.json(fail('用户名和密码不能为空'));
    }
    const result = await authService.register(username, password, realName, email, phone, idCard, address);
    if (result.success) {
      res.json(success(null, result.message));
    } else {
      res.json(fail(result.message));
    }
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// POST /api/auth/logout
router.post('/logout', authMiddleware, async (req, res) => {
  try {
    const result = await authService.logout(req.user.username, req.ip);
    res.json(success(null, result.message));
  } catch (err) {
    console.error('Logout error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// GET /api/auth/status
router.get('/status', authMiddleware, async (req, res) => {
  try {
    const result = await authService.checkAccountStatus(req.user.username);
    res.json(success(result));
  } catch (err) {
    console.error('Status check error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

module.exports = router;
