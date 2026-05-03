const express = require('express');
const router = express.Router();
const stockService = require('../services/stockService');
const { success, fail } = require('../utils/response');

// GET /api/indices
router.get('/', async (req, res) => {
  try {
    const indices = await stockService.getIndices();
    res.json(success(indices));
  } catch (err) {
    console.error('Get indices error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

module.exports = router;
