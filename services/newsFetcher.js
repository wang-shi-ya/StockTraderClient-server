const axios = require('axios');

// 多个财经新闻源，按顺序尝试
const SOURCES = [
  {
    name: 'sina',
    async fetch() {
      const url = 'https://feed.mix.sina.com.cn/api/roll/get?pageid=153&lid=2509&k=&num=50&page=1&r=' + Math.random();
      const resp = await axios.get(url, {
        timeout: 8000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Referer': 'https://finance.sina.com.cn/'
        }
      });
      const list = resp.data?.result?.data || [];
      return list.map(item => ({
        title: item.title || '',
        source: item.mediaName || item.source || '新浪财经',
        content: formatContent(item.intro || ''),
        category: mapCategory(item.title || '', item.keywords || ''),
        related_symbols: extractSymbols(item.title || '', item.intro || ''),
        url: item.url || '',
        source_code: '',
        publish_time: item.ctime ? new Date(parseInt(item.ctime) * 1000).toISOString().slice(0, 19).replace('T', ' ') : nowStr()
      }));
    }
  },
  {
    name: 'eastmoney',
    async fetch() {
      const url = 'https://np-listapi.eastmoney.com/comm/web/getNewsByCategory?client=web&biz=news_rec&needInterconnection=1&pageSize=50&pageIndex=1';
      const resp = await axios.get(url, {
        timeout: 8000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Referer': 'https://www.eastmoney.com/'
        }
      });
      const list = resp.data?.data?.list || [];
      return list.map(item => {
        // 优先取 body（完整正文），其次 content，最后 digest（摘要）
        let content = formatContent(item.body || item.content || item.digest || '');
        return {
          title: item.title || '',
          source: item.source || '东方财富',
          content: content,
          category: mapCategory(item.title || '', item.keywords || ''),
          related_symbols: extractSymbols(item.title || '', content),
          url: item.url || '',
          source_code: item.code || '',
          publish_time: item.showTime || item.publishTime || nowStr()
        };
      });
    }
  }
];

function nowStr() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

function formatContent(text) {
  return (text || '').replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, ' ').replace(/\s{2,}/g, '\n').trim();
}

function mapCategory(title, keywords) {
  const t = title + ' ' + keywords;
  if (/央行|利率|降准|降息|GDP|CPI|PMI|经济|通胀|政策|国务院|发改委|财政部|统计局|人民币|汇率|国债/.test(t)) return '宏观';
  if (/股|涨停|跌停|A股|港股|美股|IPO|分红|业绩|净利|营收|股价|市值|公告|减持|增持|回购/.test(t)) return '个股';
  return '行业';
}

function extractSymbols(title, content) {
  const text = title + ' ' + content;
  const codes = text.match(/\b(00[0-9]{4}|30[0-9]{4}|60[0-9]{4})\b/g);
  if (!codes) return '';
  return [...new Set(codes)].slice(0, 5).join(',');
}

/**
 * 抓取文章页面，提取正文内容
 * 通过分析 <p> 标签聚类找到页面主体内容区域
 */
async function scrapeArticlePage(url) {
  if (!url) return '';
  try {
    console.log(`[NewsFetcher] Scraping article: ${url}`);
    const resp = await axios.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        'Referer': url.includes('eastmoney') ? 'https://finance.eastmoney.com/' : 'https://finance.sina.com.cn/'
      }
    });
    const html = String(resp.data || '');

    // 去掉 script / style / nav / header / footer / aside
    let cleaned = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, '')
      .replace(/<header[^>]*>[\s\S]*?<\/header>/gi, '')
      .replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, '')
      .replace(/<aside[^>]*>[\s\S]*?<\/aside>/gi, '');

    // 优先查找文章主体区域
    let bodyHtml = '';
    const contentPatterns = [
      /<div[^>]*id="(?:ContentBody|ArticleBody|article-body|mainContent|artibody|content)"[^>]*>([\s\S]*?)<\/div>/i,
      /<div[^>]*class="(?:article-content|article-body|newsContent|article_content|artibody|news-content|content-body|article-text)"[^>]*>([\s\S]*?)<\/div>/i,
      /<article[^>]*>([\s\S]*?)<\/article>/i,
      /<section[^>]*class="(?:article|content)"[^>]*>([\s\S]*?)<\/section>/i,
    ];
    for (const pat of contentPatterns) {
      const m = cleaned.match(pat);
      if (m && m[1]) {
        bodyHtml = m[1];
        break;
      }
    }
    if (!bodyHtml) bodyHtml = cleaned;

    // 提取所有 <p> 标签中的文字，过滤过短的
    const paragraphs = [];
    const pRegex = /<p[^>]*>([\s\S]*?)<\/p>/gi;
    let match;
    while ((match = pRegex.exec(bodyHtml)) !== null) {
      const text = match[1]
        .replace(/<[^>]+>/g, '')
        .replace(/&[a-z]+;/g, ' ')
        .replace(/&#?\w+;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (text.length > 25) {
        paragraphs.push(text);
      }
    }

    // 回退：没有 <p> 标签时，直接提取 body 全部文本
    if (paragraphs.length === 0 && bodyHtml) {
      const text = bodyHtml
        .replace(/<[^>]+>/g, '\n')
        .replace(/&[a-z]+;/g, ' ')
        .replace(/&#?\w+;/g, ' ')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      if (text.length > 100) {
        paragraphs.push(text);
      }
    }

    if (paragraphs.length === 0) {
      console.warn(`[NewsFetcher] No content found for ${url}`);
      return '';
    }
    const result = paragraphs.join('\n\n');
    console.log(`[NewsFetcher] Scraped ${result.length} chars (${paragraphs.length} paragraphs) from ${url}`);
    return result;
  } catch (err) {
    console.warn(`[NewsFetcher] Scrape failed for ${url}:`, err.message);
    return '';
  }
}

/**
 * 获取文章正文：先尝试页面抓取，再尝试东方财富 API
 */
async function fetchArticleBody(url, sourceCode) {
  // 优先用 URL 抓取页面
  if (url) {
    const body = await scrapeArticlePage(url);
    if (body && body.length > 100) return body;
  }
  // 回退：东方财富 API
  if (sourceCode) {
    try {
      const apiUrl = `https://np-listapi.eastmoney.com/comm/web/getNewsBody?client=web&biz=news_rec&code=${sourceCode}`;
      const resp = await axios.get(apiUrl, {
        timeout: 5000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Referer': 'https://www.eastmoney.com/'
        }
      });
      const body = formatContent(resp.data?.data?.body || resp.data?.data?.content || '');
      if (body && body.length > 100) return body;
    } catch { /* ignore */ }
  }
  return '';
}

/**
 * 判断内容是否为简短摘要（< 150 字视为需要补充）
 */
function isShortContent(content) {
  return (content || '').length < 150;
}

async function fetchAllNews() {
  let allNews = [];

  for (const source of SOURCES) {
    try {
      console.log(`[NewsFetcher] Trying source: ${source.name}`);
      const items = await source.fetch();
      if (items.length > 0) {
        console.log(`[NewsFetcher] Got ${items.length} items from ${source.name}`);
        allNews = allNews.concat(items);
        break; // 第一个成功就停止
      }
    } catch (err) {
      console.warn(`[NewsFetcher] Source ${source.name} failed:`, err.message);
    }
  }

  // 对前 N 篇有 URL 但内容过短的文章，抓取完整正文（避免全部抓取导致超时）
  const shortItems = allNews.filter(it => it.url && isShortContent(it.content));
  const toEnrich = shortItems.slice(0, 15);
  if (toEnrich.length > 0) {
    console.log(`[NewsFetcher] Enriching ${toEnrich.length} of ${shortItems.length} short-content items...`);
    let enriched = 0;
    for (const item of toEnrich) {
      const body = await fetchArticleBody(item.url, item.source_code);
      if (body && body.length > item.content.length) {
        item.content = body;
        enriched++;
      }
    }
    console.log(`[NewsFetcher] Enriched ${enriched} items with full body`);
  }

  return allNews;
}

/**
 * 保存新闻到数据库，使用 title_hash 唯一键去重
 */
async function saveToDatabase(pool, newsList) {
  if (newsList.length === 0) return 0;

  const conn = await pool.getConnection();
  let saved = 0;

  try {
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS news (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(500) NOT NULL,
        source VARCHAR(100) DEFAULT '',
        content TEXT,
        category VARCHAR(20) DEFAULT '行业',
        related_symbols VARCHAR(200) DEFAULT '',
        url VARCHAR(500) DEFAULT '',
        source_code VARCHAR(50) DEFAULT '',
        title_hash VARCHAR(64) DEFAULT '',
        publish_time DATETIME,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_publish_time (publish_time),
        INDEX idx_category (category)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 动态添加列（兼容旧表）
    for (const col of ['url', 'source_code', 'title_hash']) {
      try {
        await conn.execute(`ALTER TABLE news ADD COLUMN ${col} VARCHAR(500) DEFAULT ''`);
      } catch { /* 列已存在则忽略 */ }
    }

    // 确保唯一索引存在
    try {
      await conn.execute('ALTER TABLE news ADD UNIQUE INDEX idx_title_hash (title_hash)');
    } catch { /* 已存在 */ }

    const sql = `
      INSERT INTO news (title, source, content, category, related_symbols, url, source_code, title_hash, publish_time)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        content = IF(CHAR_LENGTH(content) < CHAR_LENGTH(VALUES(content)), VALUES(content), content),
        url = IF(VALUES(url) != '', VALUES(url), url),
        source_code = IF(VALUES(source_code) != '', VALUES(source_code), source_code)
    `;

    const crypto = require('crypto');
    for (const news of newsList) {
      if (!news.title) continue;
      try {
        const titleHash = crypto.createHash('md5').update(news.title.substring(0, 255)).digest('hex');
        const [result] = await conn.execute(sql, [
          news.title.substring(0, 500),
          news.source || '',
          news.content || '',
          news.category || '行业',
          news.related_symbols || '',
          news.url || '',
          news.source_code || '',
          titleHash,
          news.publish_time || nowStr()
        ]);
        if (result.affectedRows > 0) saved++;
      } catch {
        // 跳过重复或格式异常的条目
      }
    }
  } finally {
    conn.release();
  }

  return saved;
}

module.exports = { fetchAllNews, saveToDatabase, fetchArticleBody, isShortContent, nowStr };
