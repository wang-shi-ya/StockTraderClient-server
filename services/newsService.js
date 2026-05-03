const pool = require('../config/db');
const { fetchAllNews, saveToDatabase, fetchArticleBody, isShortContent } = require('./newsFetcher');

// ── 实时新闻拉取状态 ──
let refreshPromise = null;   // 防止并发刷新
let lastRefreshTime = 0;     // 上次刷新时间戳

function mapRow(row) {
  return {
    id: row.id,
    title: row.title,
    source: row.source,
    content: row.content,
    category: row.category,
    time: row.time,
    url: row.url || '',
    sourceCode: row.source_code || '',
    publishTime: row.publish_time,
    createdAt: row.created_at
  };
}

const newsService = {
  async getNewsList(category = 'all', page = 1, size = 20, keyword = '') {
    const conn = await pool.getConnection();
    try {
      const offset = (page - 1) * size;

      let query = `
        SELECT id, title, source, content, category, url, source_code,
               DATE_FORMAT(publish_time, '%Y-%m-%d %H:%i') as time,
               publish_time, created_at
        FROM news
      `;
      let countQuery = 'SELECT COUNT(*) as total FROM news';
      let params = [];
      let countParams = [];

      const conditions = [];

      if (category !== 'all') {
        conditions.push('category = ?');
        params.push(category);
        countParams.push(category);
      }

      if (keyword) {
        conditions.push('(title LIKE ? OR content LIKE ?)');
        params.push(`%${keyword}%`, `%${keyword}%`);
        countParams.push(`%${keyword}%`, `%${keyword}%`);
      }

      if (conditions.length > 0) {
        const clause = ' WHERE ' + conditions.join(' AND ');
        query += clause;
        countQuery += clause;
      }

      query += ' ORDER BY publish_time DESC LIMIT ? OFFSET ?';
      params.push(size, offset);

      const [rows] = await conn.query(query, params);
      const [countResult] = await conn.query(countQuery, countParams);
      const total = countResult[0].total;

      return {
        list: rows.map(mapRow),
        total
      };
    } finally {
      conn.release();
    }
  },

  async getNewsDetail(id) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        `SELECT id, title, source, content, category, url, source_code,
                DATE_FORMAT(publish_time, '%Y-%m-%d %H:%i') as time,
                publish_time, created_at
         FROM news WHERE id = ?`,
        [id]
      );

      if (rows.length === 0) return null;
      return mapRow(rows[0]);
    } finally {
      conn.release();
    }
  },

  async getStockNews(symbol) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        `SELECT id, title, source, content, category, url, source_code,
                DATE_FORMAT(publish_time, '%Y-%m-%d %H:%i') as time,
                publish_time, created_at
         FROM news
         WHERE related_symbols LIKE ?
         ORDER BY publish_time DESC
         LIMIT 50`,
        [`%${symbol}%`]
      );

      return rows.map(mapRow);
    } finally {
      conn.release();
    }
  },

  async getTotalCount() {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query('SELECT COUNT(*) as total FROM news');
      return rows[0].total;
    } catch {
      return 0;
    } finally {
      conn.release();
    }
  },

  async clearAndRefresh() {
    const conn = await pool.getConnection();
    try {
      await conn.query('DELETE FROM news');
      console.log('[NewsService] Cleared old news data');
    } finally {
      conn.release();
    }
    // 绕过冷却时间，强制重新拉取
    lastRefreshTime = 0;
    refreshPromise = null;
    return this.refreshNews();
  },

  async refreshNews() {
    // 防止并发刷新，且 5 分钟内不重复拉取
    const now = Date.now();
    if (refreshPromise) return refreshPromise;
    if (now - lastRefreshTime < 5 * 60 * 1000) return;

    refreshPromise = (async () => {
      try {
        console.log('[NewsService] Fetching real news from external sources...');
        const newsList = await fetchAllNews();
        if (newsList.length > 0) {
          const saved = await saveToDatabase(pool, newsList);
          console.log(`[NewsService] Saved ${saved} new items to database`);
        }
        lastRefreshTime = Date.now();
      } catch (err) {
        console.error('[NewsService] refreshNews error:', err.message);
      } finally {
        refreshPromise = null;
      }
    })();

    return refreshPromise;
  },

  getLastRefreshTime() {
    return lastRefreshTime;
  },

  /**
   * 按需丰富新闻正文：若内容过短且有 source_code，则从东方财富拉取完整正文
   */
  async enrichNewsDetail(news) {
    if (!news || !isShortContent(news.content)) return news;
    // 需要有 url 或 sourceCode 才能补充正文
    if (!news.url && !news.sourceCode) return news;

    try {
      console.log(`[NewsService] Enriching detail for news ${news.id}`);
      const body = await fetchArticleBody(news.url, news.sourceCode);
      if (body && body.length > news.content.length) {
        // 更新数据库中的正文，下次直接返回完整内容
        const conn = await pool.getConnection();
        try {
          await conn.query('UPDATE news SET content = ? WHERE id = ?', [body, news.id]);
        } finally {
          conn.release();
        }
        news.content = body;
      }
    } catch (err) {
      console.warn(`[NewsService] Enrich detail failed for ${news.id}:`, err.message);
    }
    return news;
  },

  async getSampleNews(category = 'all', keyword = '') {
    const allNews = [
      {
        id: 1,
        title: 'A股三大指数集体上涨，沪指收复3000点',
        source: '证券时报',
        content: '今日A股市场迎来强势反弹，三大指数全线上涨。截至收盘，上证指数报3012.56点，涨幅1.52%；深证成指报9567.23点，涨幅1.89%；创业板指报1876.45点，涨幅2.13%。成交量明显放大，两市合计成交突破8000亿元。盘面上，半导体、人工智能等科技板块涨幅居前，多只个股涨停。银行、保险等金融股表现稳健，为指数提供有力支撑。北向资金今日净流入超120亿元，为近三个月来最大单日净流入。分析人士指出，近期政策利好不断叠加经济数据企稳回升，市场信心明显恢复，预计短期内A股仍将维持震荡上行格局。',
        category: '宏观',
        url: '',
        sourceCode: '',
        time: '2026-05-03 15:00',
        publishTime: new Date('2026-05-03 15:00:00')
      },
      {
        id: 2,
        title: '科技板块领涨两市，半导体概念股表现抢眼',
        source: '上海证券报',
        content: '科技板块今日表现亮眼，半导体、人工智能、云计算等细分领域全线上涨。其中，半导体板块整体涨幅超过3%，多只个股涨停。分析人士认为，随着国内芯片产业链的不断完善，相关公司业绩有望持续增长。消息面上，工信部近期发布了芯片产业扶持政策的实施细则，将对符合条件的芯片企业给予税收减免和研发补贴。多家券商发布研报看好半导体板块后市表现，认为国产替代进程将加速推进。此外，人工智能商业化进程加快，多家上市公司宣布布局大模型赛道，带动AI概念股集体走强。',
        category: '行业',
        url: '',
        sourceCode: '',
        time: '2026-05-03 14:30',
        publishTime: new Date('2026-05-03 14:30:00')
      },
      {
        id: 3,
        title: '贵州茅台发布2026年一季度报，净利润同比增长12.5%',
        source: '中国证券报',
        content: '贵州茅台今日晚间发布2026年一季度业绩报告，报告期内公司实现营业收入325.6亿元，同比增长11.2%；实现净利润168.3亿元，同比增长12.5%。公司表示，业绩增长主要得益于产品结构优化和市场拓展。具体来看，茅台酒实现营收268.5亿元，同比增长10.8%；系列酒实现营收57.1亿元，同比增长13.2%。直销渠道占比进一步提升至45.3%，较去年同期提高3.2个百分点。公司同时宣布将加大海外市场拓展力度，计划在东南亚和欧洲增设体验中心。值得注意的是，公司毛利率为91.8%，同比微降0.3个百分点，主要系原材料成本小幅上升。',
        category: '个股',
        url: '',
        sourceCode: '',
        time: '2026-05-03 19:00',
        publishTime: new Date('2026-05-03 19:00:00')
      },
      {
        id: 4,
        title: '央行宣布降准0.5个百分点，释放长期资金约1万亿元',
        source: '财经网',
        content: '中国人民银行今日宣布，自2026年5月10日起，下调金融机构存款准备金率0.5个百分点。本次降准将释放长期资金约1万亿元，有效增加金融机构支持实体经济的稳定资金来源。央行表示，此次降准旨在优化金融机构资金结构，增加长期稳定资金来源，支持实体经济发展。本次下调后，金融机构加权平均存款准备金率约为7.2%，处于历史较低水平。分析人士认为，此次降准力度超出市场预期，体现了货币政策稳增长、促发展的政策取向。预计后续还将有结构性货币政策工具出台，精准支持科技创新、绿色发展等重点领域。',
        category: '宏观',
        url: '',
        sourceCode: '',
        time: '2026-05-02 18:00',
        publishTime: new Date('2026-05-02 18:00:00')
      },
      {
        id: 5,
        title: '新能源汽车销量持续增长，4月销量创历史新高',
        source: '每日财经',
        content: '据中国汽车工业协会数据显示，2026年4月国内新能源汽车销量达到78.5万辆，同比增长28.3%，创历史新高。其中，纯电动车销量56.2万辆，插电混动车销量22.3万辆。从品牌来看，比亚迪以23.8万辆的月销量继续领跑，特斯拉中国以7.2万辆位居第二，五菱、理想、蔚来等品牌销量也均超过2万辆。出口方面，4月新能源汽车出口11.2万辆，同比增长35.6%，显示出强劲的海外需求。分析人士指出，新能源汽车市场的快速增长主要受益于产品力提升、充电基础设施完善以及消费者认可度提高。预计全年新能源汽车销量有望突破1100万辆。',
        category: '行业',
        url: '',
        sourceCode: '',
        time: '2026-05-02 10:00',
        publishTime: new Date('2026-05-02 10:00:00')
      }
    ];

    let filtered = allNews;

    if (category !== 'all') {
      const catMap = { macro: '宏观', industry: '行业', stock: '个股' };
      const catName = catMap[category] || category;
      filtered = filtered.filter(n => n.category === catName);
    }

    if (keyword) {
      const kw = keyword.toLowerCase();
      filtered = filtered.filter(n =>
        n.title.toLowerCase().includes(kw) || n.content.toLowerCase().includes(kw)
      );
    }

    return {
      list: filtered,
      total: filtered.length
    };
  }
};

module.exports = newsService;
