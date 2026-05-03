const express = require('express');
const router = express.Router();
const orderService = require('../services/orderService');
const { authMiddleware } = require('../middleware/auth');
const { success, fail } = require('../utils/response');

// POST /api/orders
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { symbol, side, quantity, price } = req.body;
    const result = await orderService.placeOrder(
      req.user.username, symbol, side, quantity, price, req.ip
    );
    if (result.success) {
      res.json(success(result.order, result.message));
    } else {
      res.json(fail(result.message));
    }
  } catch (err) {
    console.error('Place order error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// DELETE /api/orders/:orderId
router.delete('/:orderId', authMiddleware, async (req, res) => {
  try {
    const result = await orderService.cancelOrder(req.user.username, req.params.orderId);
    if (result.success) {
      res.json(success(null, result.message));
    } else {
      res.json(fail(result.message));
    }
  } catch (err) {
    console.error('Cancel order error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// PUT /api/orders/:orderId/fill
router.put('/:orderId/fill', authMiddleware, async (req, res) => {
  try {
    const result = await orderService.fillOrder(req.user.username, req.params.orderId, req.ip);
    if (result.success) {
      res.json(success(result.order, result.message));
    } else {
      res.json(fail(result.message));
    }
  } catch (err) {
    console.error('Fill order error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// GET /api/orders
router.get('/', authMiddleware, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 100;
    const orders = await orderService.getOrderHistory(req.user.username, limit);
    res.json(success(orders));
  } catch (err) {
    console.error('Get orders error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

module.exports = router;
