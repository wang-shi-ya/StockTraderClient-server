const express = require('express');
const router = express.Router();
const stockService = require('../services/stockService');
const { success, fail } = require('../utils/response');

// GET /api/stocks
router.get('/', async (req, res) => {
  try {
    const stocks = await stockService.getStockList();
    res.json(success(stocks));
  } catch (err) {
    console.error('Get stock list error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// GET /api/stocks/:symbol/quote
router.get('/:symbol/quote', async (req, res) => {
  try {
    const quote = await stockService.getQuote(req.params.symbol);
    res.json(success(quote));
  } catch (err) {
    console.error('Get quote error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// GET /api/stocks/:symbol/kline?period=1d&count=100
router.get('/:symbol/kline', async (req, res) => {
  try {
    const { period = '1d', count = '100' } = req.query;
    const kline = await stockService.getKLineData(req.params.symbol, period, parseInt(count, 10));
    res.json(success(kline));
  } catch (err) {
    console.error('Get kline error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

module.exports = router;
