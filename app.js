require('dotenv').config();

const express = require('express');
const cors = require('cors');
const http = require('http');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const adminRoutes = require('./routes/admin');
const stockRoutes = require('./routes/stock');
const orderRoutes = require('./routes/order');
const positionRoutes = require('./routes/position');
const companyRoutes = require('./routes/company');
const indexRoutes = require('./routes/index');
const sectorRoutes = require('./routes/sector');
const newsRoutes = require('./routes/news');

const { initWebSocket } = require('./websocket/quoteServer');

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/stocks', stockRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/positions', positionRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/indices', indexRoutes);
app.use('/api/sectors', sectorRoutes);
app.use('/api/news', newsRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404
app.use((req, res) => {
  res.status(404).json({ code: -1, message: 'Not found', data: null });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ code: -1, message: 'Internal server error', data: null });
});

// News auto-refresh: pull real news on startup, then every 10 minutes
const newsService = require('./services/newsService');

async function startNewsRefresh() {
  // 延迟 3 秒等数据库就绪
  await new Promise(r => setTimeout(r, 3000));
  try {
    const count = await newsService.getTotalCount();
    if (count === 0) {
      console.log('[App] News table empty, fetching real news...');
    }
    await newsService.refreshNews();
  } catch (err) {
    console.warn('[App] Initial news fetch failed:', err.message);
  }
  // 每 10 分钟刷新一次
  setInterval(() => {
    newsService.refreshNews().catch(() => {});
  }, 10 * 60 * 1000);
}

// Initialize WebSocket
initWebSocket(server);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Stock Trader Server running on port ${PORT}`);
  console.log(`WebSocket server ready`);
  startNewsRefresh();
});
