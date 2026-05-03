const pool = require('../config/db');
const https = require('https');

// ---- East Money API helpers ----

function httpGet(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (e) {
          reject(new Error(`Parse error: ${body.substring(0, 200)}`));
        }
      });
    }).on('error', reject);
  });
}

// Convert stock symbol to East Money secid
// SH stocks: 600xxx,601xxx,603xxx,605xxx → 1.{code}
// SZ stocks: 000xxx-003xxx,300xxx,301xxx → 0.{code}
function toSecid(symbol) {
  const code = symbol.replace(/\.(SH|SZ)$/i, '').toUpperCase();
  if (/^6/.test(code)) return `1.${code}`;
  return `0.${code}`;
}

// Convert K-line period to East Money klt code
function toKlt(period) {
  const map = { '1m': 1, '5m': 5, '15m': 15, '30m': 30, '1h': 60, '1d': 101, '1w': 102 };
  return map[period] || 101;
}

// ---- In-memory cache to avoid rate limiting ----
const cache = {
  quotes: new Map(),    // symbol → { data, ts }
  kline: new Map(),     // key → { data, ts }
  indices: null,
  indicesTs: 0,
};

const CACHE_TTL = {
  quote: 3000,    // 3s for quotes
  kline: 300000,  // 5min for K-line (historical data doesn't change fast)
  index: 5000,    // 5s for indices
};

// ---- Stock Code / Name reference prices ----
const BASE_PRICES = {
  '000001': 15.50, '000002': 25.30, '000333': 50.20, '000338': 12.50,
  '000651': 35.80, '000858': 18.90, '000895': 28.60,
  '600000': 12.80, '600009': 45.30, '600016': 8.90, '600028': 5.80,
  '600030': 18.50, '600031': 22.40, '600036': 35.20, '600050': 5.20,
  '600104': 25.70, '600276': 45.80, '600309': 85.60, '600519': 1800.0,
  '600585': 38.90, '600690': 28.30, '600887': 32.50, '600900': 15.20,
  '601006': 12.40, '601012': 55.80, '601018': 8.60, '601088': 18.90,
  '601166': 18.20, '601186': 9.80, '601229': 6.50, '601288': 3.80,
  '601318': 48.50, '601328': 4.20, '601398': 4.50, '601628': 32.80,
  '601668': 5.90, '601688': 16.30, '601766': 6.80, '601818': 3.60,
  '601857': 7.80, '601888': 68.50, '601989': 4.20, '603259': 85.60,
  '603288': 68.90, '603501': 95.80, '603799': 42.30, '603986': 128.50,
};

function getBasePrice(symbol) {
  const code = symbol.replace(/\.(SH|SZ)$/i, '').toUpperCase();
  return BASE_PRICES[code] || 20.0;
}

// ---- Real quote fetching ----

async function fetchQuote(symbol) {
  const secid = toSecid(symbol);
  const fields = 'f43,f44,f45,f46,f47,f48,f50,f51,f52,f57,f58,f60,f116,f117,f162,f167,f168,f169,f170,f171';
  const url = `https://push2.eastmoney.com/api/qt/stock/get?secid=${secid}&fields=${fields}`;

  const resp = await httpGet(url);
  if (!resp || !resp.data) throw new Error('Quote not available');

  const d = resp.data;
  return {
    symbol: symbol.toUpperCase(),
    currentPrice: (d.f43 || 0) / 100,
    change: (d.f169 || 0) / 100,
    changePercent: (d.f170 || 0) / 100,
    openPrice: (d.f46 || 0) / 100,
    highPrice: (d.f44 || 0) / 100,
    lowPrice: (d.f45 || 0) / 100,
    prevClose: (d.f60 || 0) / 100,
    volume: d.f47 || 0,
    turnover: d.f48 || 0,
    pe: (d.f162 || 0) / 100,
    pb: (d.f167 || 0) / 100,
    bidPrices: [],
    bidVolumes: [],
    askPrices: [],
    askVolumes: [],
    updateTime: new Date().toISOString(),
  };
}

async function fetchKLine(symbol, period, count) {
  const secid = toSecid(symbol);
  const klt = toKlt(period);
  const url = `https://push2his.eastmoney.com/api/qt/stock/kline/get?secid=${secid}&fields1=f1,f2,f3,f4,f5,f6&fields2=f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61&klt=${klt}&fqt=0&end=20500101&lmt=${count}`;

  const resp = await httpGet(url);
  if (!resp || !resp.data || !resp.data.klines) return [];

  return resp.data.klines.map(line => {
    const parts = line.split(',');
    return {
      dateTime: new Date(parts[0]).toISOString(),
      open: parseFloat(parts[1]) || 0,
      close: parseFloat(parts[2]) || 0,
      high: parseFloat(parts[3]) || 0,
      low: parseFloat(parts[4]) || 0,
      volume: parseInt(parts[5], 10) || 0,
      turnover: parseFloat(parts[6]) || 0,
      period,
    };
  });
}

async function fetchIndexData() {
  const indices = [
    { code: '1.000001', name: '上证指数' },
    { code: '0.399001', name: '深证成指' },
    { code: '0.399006', name: '创业板指' },
    { code: '1.000016', name: '上证50' },
    { code: '1.000300', name: '沪深300' },
  ];

  const results = await Promise.all(indices.map(async (idx) => {
    try {
      const url = `https://push2.eastmoney.com/api/qt/stock/get?secid=${idx.code}&fields=f43,f44,f45,f46,f47,f48,f57,f58,f169,f170`;
      const resp = await httpGet(url);
      const d = resp.data || {};
      return {
        code: idx.code.split('.')[1],
        name: idx.name,
        currentValue: (d.f43 || 0) / 100,
        change: (d.f169 || 0) / 100,
        changePercent: (d.f170 || 0) / 100,
        volume: d.f47 || 0,
        turnover: d.f48 || 0,
        updateTime: new Date().toISOString(),
      };
    } catch (e) {
      return null;
    }
  }));

  return results.filter(Boolean);
}

// ---- Public service ----

const stockService = {
  async getStockList() {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query('SELECT symbol, name FROM stocks ORDER BY symbol');
      return rows;
    } finally {
      conn.release();
    }
  },

  async getStockName(symbol) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query('SELECT name FROM stocks WHERE symbol = ?', [symbol]);
      if (rows.length > 0) return rows[0].name;
      const [crows] = await conn.query('SELECT name FROM companies WHERE symbol = ?', [symbol]);
      return crows.length > 0 ? crows[0].name : symbol;
    } finally {
      conn.release();
    }
  },

  async getQuote(symbol) {
    const sym = symbol.toUpperCase();
    // Return cached data if still fresh
    const cached = cache.quotes.get(sym);
    if (cached && Date.now() - cached.ts < CACHE_TTL.quote) {
      return cached.data;
    }
    try {
      const quote = await fetchQuote(sym);
      cache.quotes.set(sym, { data: quote, ts: Date.now() });
      return quote;
    } catch (e) {
      if (cached) return cached.data;
      console.warn(`Quote fetch failed for ${sym}, using fallback:`, e.message);
      return generateFallbackQuote(sym);
    }
  },

  async getKLineData(symbol, period, count) {
    const sym = symbol.toUpperCase();
    const key = `${sym}_${period}_${count}`;
    const cached = cache.kline.get(key);
    if (cached && Date.now() - cached.ts < CACHE_TTL.kline) {
      return cached.data;
    }
    try {
      const data = await fetchKLine(sym, period, count);
      cache.kline.set(key, { data, ts: Date.now() });
      return data;
    } catch (e) {
      if (cached) return cached.data;
      console.warn(`K-line fetch failed for ${sym}, using fallback:`, e.message);
      return generateFallbackKLine(sym, period, count);
    }
  },

  async getIndices() {
    if (cache.indices && Date.now() - cache.indicesTs < CACHE_TTL.index) {
      return cache.indices;
    }
    try {
      const data = await fetchIndexData();
      if (data.length > 0) {
        cache.indices = data;
        cache.indicesTs = Date.now();
        return data;
      }
    } catch (e) {
      console.warn('Index fetch failed, using fallback:', e.message);
    }
    if (cache.indices) return cache.indices;
    return generateFallbackIndices();
  },

  getSectors() {
    // East Money sector API requires different endpoint; keep as cached/mock for now
    return generateFallbackSectors();
  },
};

// ---- Seeded PRNG (mulberry32) for deterministic fallback data ----
function seededRandom(seed) {
  let s = seed | 0;
  return function () {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return hash;
}

// ---- Fallback mock data (when API is unreachable) ----

function generateFallbackQuote(symbol) {
  const rand = seededRandom(hashStr(symbol + '_quote'));
  const basePrice = getBasePrice(symbol);
  const changePercent = (rand() - 0.5) * 0.1;
  const currentPrice = basePrice * (1 + changePercent);
  return {
    symbol,
    currentPrice: Math.round(currentPrice * 100) / 100,
    change: Math.round((currentPrice - basePrice) * 100) / 100,
    changePercent: Math.round(changePercent * 10000) / 100,
    openPrice: basePrice,
    highPrice: Math.round(currentPrice * 1.02 * 100) / 100,
    lowPrice: Math.round(currentPrice * 0.98 * 100) / 100,
    prevClose: basePrice,
    volume: 0, turnover: 0, pe: 0, pb: 0,
    bidPrices: [], bidVolumes: [], askPrices: [], askVolumes: [],
    updateTime: new Date().toISOString(),
  };
}

function generateFallbackKLine(symbol, period, count) {
  const rand = seededRandom(hashStr(symbol + '_' + period));
  const intervals = { '1m': 60, '5m': 300, '15m': 900, '30m': 1800, '1h': 3600, '1d': 86400, '1w': 604800 };
  const interval = intervals[period] || 86400;
  const basePrice = getBasePrice(symbol);
  const now = Math.floor(Date.now() / 1000);
  const data = [];
  let price = basePrice;

  for (let i = count - 1; i >= 0; i--) {
    const timestamp = now - i * interval;
    const open = price;
    const change = (rand() - 0.5) * 0.06;
    const close = open * (1 + change);
    const high = Math.max(open, close) * (1 + rand() * 0.02);
    const low = Math.min(open, close) * (1 - rand() * 0.02);
    const volume = Math.floor(rand() * 900000) + 100000;
    data.push({
      dateTime: new Date(timestamp * 1000).toISOString(),
      open: Math.round(open * 100) / 100,
      high: Math.round(high * 100) / 100,
      low: Math.round(low * 100) / 100,
      close: Math.round(close * 100) / 100,
      volume,
      turnover: Math.round(volume * ((high + low) / 2) * 100) / 100,
      period,
    });
    price = close;
  }
  return data;
}

function generateFallbackIndices() {
  const indices = [
    { code: '000001', name: '上证指数', base: 3200 },
    { code: '399001', name: '深证成指', base: 11000 },
    { code: '399006', name: '创业板指', base: 2200 },
    { code: '000016', name: '上证50', base: 2800 },
    { code: '000300', name: '沪深300', base: 3800 },
  ];
  return indices.map(idx => {
    const rand = seededRandom(hashStr(idx.code + '_index'));
    const change = (rand() - 0.5) * 200;
    const value = idx.base + change;
    return {
      code: idx.code,
      name: idx.name,
      currentValue: Math.round(value * 100) / 100,
      change: Math.round(change * 100) / 100,
      changePercent: Math.round((change / (value - change)) * 10000) / 100,
      volume: Math.floor(rand() * 90000000) + 10000000,
      turnover: Math.round((Math.floor(rand() * 90000000) + 10000000) * value * 100) / 100,
      updateTime: new Date().toISOString(),
    };
  });
}

function generateFallbackSectors() {
  const sectors = [
    { code: 'BK0001', name: '银行' },
    { code: 'BK0002', name: '房地产' },
    { code: 'BK0003', name: '医药生物' },
    { code: 'BK0004', name: '电子' },
    { code: 'BK0005', name: '食品饮料' },
  ];
  return sectors.map(s => {
    const rand = seededRandom(hashStr(s.code + '_sector'));
    const stockCount = Math.floor(rand() * 150) + 50;
    const riseCount = Math.floor(stockCount * (0.3 + rand() * 0.4));
    return {
      code: s.code, name: s.name,
      changePercent: Math.round((rand() - 0.5) * 10 * 100) / 100,
      turnover: Math.floor(rand() * 900000000) + 100000000,
      stockCount, riseCount, fallCount: stockCount - riseCount,
      updateTime: new Date().toISOString(),
    };
  });
}

// Export both the service and standalone generators (for WebSocket)
module.exports = stockService;
module.exports.getBasePrice = getBasePrice;
module.exports.BASE_PRICES = BASE_PRICES;
module.exports.generateQuote = async (symbol) => stockService.getQuote(symbol);
module.exports.generateIndexData = async () => stockService.getIndices();
module.exports.generateSectorData = () => stockService.getSectors();
