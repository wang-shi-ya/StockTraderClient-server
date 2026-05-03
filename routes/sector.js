const express = require('express');
const router = express.Router();
const stockService = require('../services/stockService');
const { success, fail } = require('../utils/response');

// GET /api/sectors
router.get('/', (req, res) => {
  try {
    const sectors = stockService.getSectors();
    res.json(success(sectors));
  } catch (err) {
    console.error('Get sectors error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

module.exports = router;
