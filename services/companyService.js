const pool = require('../config/db');

const companyService = {
  async getCompanyInfo(symbol) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        `SELECT symbol, name, industry, sector, total_shares, circulating_shares,
                market_cap, circulating_cap, pe, pb, roe, revenue, net_profit, report_date, updated_at
         FROM companies WHERE symbol = ?`,
        [symbol]
      );

      if (rows.length === 0) return null;

      const c = rows[0];
      return {
        symbol: c.symbol,
        name: c.name,
        industry: c.industry || '',
        sector: c.sector || '',
        totalShares: c.total_shares,
        circulatingShares: c.circulating_shares,
        marketCap: c.market_cap,
        circulatingCap: c.circulating_cap,
        pe: c.pe,
        pb: c.pb,
        roe: c.roe,
        revenue: c.revenue,
        netProfit: c.net_profit,
        reportDate: c.report_date,
        updatedAt: c.updated_at,
      };
    } finally {
      conn.release();
    }
  },

  async getCompanyAnnouncements(symbol) {
    const conn = await pool.getConnection();
    try {
      // Find company by symbol
      const [companies] = await conn.query('SELECT id, name FROM companies WHERE symbol = ?', [symbol]);
      if (companies.length === 0) return [];

      const companyId = companies[0].id;
      const companyName = companies[0].name;

      const [announcements] = await conn.query(
        "SELECT id, title, content, status, created_at, updated_at FROM announcements WHERE company_id = ? AND status = '已发布' ORDER BY created_at DESC",
        [companyId]
      );

      // Fetch image IDs for each announcement
      const result = [];
      for (const a of announcements) {
        const [images] = await conn.query(
          'SELECT id, filename, mime_type FROM announcement_images WHERE announcement_id = ?',
          [a.id]
        );
        result.push({
          companyName,
          title: a.title,
          content: a.content,
          imageIds: images.map(img => img.id),
          images: images,
          status: a.status,
          publishDate: a.created_at,
          createdAt: a.created_at,
        });
      }
      return result;
    } finally {
      conn.release();
    }
  },
};

module.exports = companyService;
