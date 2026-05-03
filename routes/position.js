const express = require('express');
const router = express.Router();
const orderService = require('../services/orderService');
const { authMiddleware } = require('../middleware/auth');
const { success, fail } = require('../utils/response');

// GET /api/positions
router.get('/', authMiddleware, async (req, res) => {
  try {
    const positions = await orderService.getPositions(req.user.username);
    res.json(success(positions));
  } catch (err) {
    console.error('Get positions error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

module.exports = router;
