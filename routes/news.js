const express = require('express');
const router = express.Router();
const newsService = require('../services/newsService');
const { success, fail } = require('../utils/response');

// 辅助：DB 查询失败时降级到样本数据
async function queryOrFallback(dbFn, fallbackFn) {
  try {
    return await dbFn();
  } catch (dbError) {
    console.warn('Database query failed, using sample data:', dbError.message);
    return await fallbackFn();
  }
}

// GET /api/news — 获取新闻列表（带回 total 以支持分页判断）
router.get('/', async (req, res) => {
  try {
    const { category = 'all', page = 1, size = 20, keyword = '' } = req.query;

    let result = await queryOrFallback(
      () => newsService.getNewsList(category, parseInt(page), parseInt(size), keyword),
      () => newsService.getSampleNews(category, keyword)
    );

    // DB 为空时自动触发一次拉取（异步，不阻塞响应）
    if (result.list && result.list.length === 0 && result.total === 0) {
      newsService.refreshNews().catch(() => {});
    }

    res.json(success(result));
  } catch (err) {
    console.error('Get news list error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// GET /api/news/:id — 获取新闻详情（内容过短时自动拉取完整正文）
router.get('/:id', async (req, res) => {
  try {
    let detail = await queryOrFallback(
      () => newsService.getNewsDetail(parseInt(req.params.id)),
      async () => {
        const sample = await newsService.getSampleNews();
        return sample.list.find(n => n.id === parseInt(req.params.id)) || null;
      }
    );

    if (!detail) {
      return res.json(fail('新闻不存在'));
    }

    // 若内容为简短摘要，尝试从东方财富拉取完整正文
    detail = await newsService.enrichNewsDetail(detail);

    res.json(success(detail));
  } catch (err) {
    console.error('Get news detail error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// GET /api/news/stock/:symbol — 获取某只股票的相关新闻
router.get('/stock/:symbol', async (req, res) => {
  try {
    let newsList = await queryOrFallback(
      () => newsService.getStockNews(req.params.symbol),
      async () => {
        const sample = await newsService.getSampleNews();
        return sample.list.filter(n =>
          n.title.includes(req.params.symbol) || n.content.includes(req.params.symbol)
        );
      }
    );

    res.json(success(newsList));
  } catch (err) {
    console.error('Get stock news error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// POST /api/news/refresh — 清空旧数据并重新拉取新闻（等待完成后响应）
router.post('/refresh', async (req, res) => {
  try {
    await newsService.clearAndRefresh();
    res.json(success({ message: '新闻刷新完成' }));
  } catch (err) {
    console.error('[NewsRoute] Manual refresh error:', err.message);
    res.status(500).json(fail('刷新失败'));
  }
});

module.exports = router;
