const express = require('express');
const router = express.Router();
const companyService = require('../services/companyService');
const { success, fail } = require('../utils/response');

// GET /api/company/:symbol
router.get('/:symbol', async (req, res) => {
  try {
    const info = await companyService.getCompanyInfo(req.params.symbol);
    if (!info) {
      return res.json(fail('公司信息不存在'));
    }
    res.json(success(info));
  } catch (err) {
    console.error('Get company info error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// GET /api/company/:symbol/announcements
router.get('/:symbol/announcements', async (req, res) => {
  try {
    const announcements = await companyService.getCompanyAnnouncements(req.params.symbol);
    res.json(success(announcements));
  } catch (err) {
    console.error('Get announcements error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// GET /api/announcements/:imageId/image — serve raw image
router.get('/announcements/:imageId/image', async (req, res) => {
  try {
    const pool = require('../config/db');
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        'SELECT image_data, mime_type, filename FROM announcement_images WHERE id = ?',
        [parseInt(req.params.imageId, 10)]
      );
      if (rows.length === 0) {
        return res.status(404).json(fail('图片不存在'));
      }
      const img = rows[0];
      res.set({
        'Content-Type': img.mime_type || 'image/png',
        'Content-Length': img.image_data.length,
        'Cache-Control': 'public, max-age=86400',
        'Content-Disposition': `inline; filename="${img.filename}"`,
      });
      res.send(img.image_data);
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Get image error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

module.exports = router;
