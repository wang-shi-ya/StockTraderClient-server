const WebSocket = require('ws');
const { generateQuote, generateIndexData, generateSectorData, BASE_PRICES } = require('../services/stockService');

const clients = new Map(); // ws -> { subscriptions: Set, username: string }

function initWebSocket(server) {
  const wss = new WebSocket.Server({ server, path: '/ws' });

  wss.on('connection', async (ws, req) => {
    console.log('WebSocket client connected');

    clients.set(ws, {
      subscriptions: new Set(),
      username: null,
    });

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        handleMessage(ws, msg);
      } catch (err) {
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
      }
    });

    ws.on('close', () => {
      console.log('WebSocket client disconnected');
      clients.delete(ws);
    });

    ws.on('error', (err) => {
      console.error('WebSocket error:', err.message);
      clients.delete(ws);
    });

    // Send initial index and sector data
    try {
      const indices = await generateIndexData();
      ws.send(JSON.stringify({ type: 'indices', data: indices }));
    } catch (e) { /* skip */ }
    ws.send(JSON.stringify({ type: 'sectors', data: generateSectorData() }));
  });

  // Broadcast quotes every 3 seconds (real API rate limiting)
  const quoteInterval = setInterval(() => {
    broadcastQuotes(wss).catch(() => {});
  }, 3000);

  // Broadcast indices and sectors every 5 seconds
  const marketInterval = setInterval(() => {
    broadcastMarketData(wss).catch(() => {});
  }, 5000);

  wss.on('close', () => {
    clearInterval(quoteInterval);
    clearInterval(marketInterval);
  });

  console.log('WebSocket server initialized on /ws');
  return wss;
}

function handleMessage(ws, msg) {
  const client = clients.get(ws);
  if (!client) return;

  switch (msg.type) {
    case 'subscribe':
      if (msg.symbol) {
        // Handle array of symbols
        if (Array.isArray(msg.symbol)) {
          msg.symbol.forEach(s => client.subscriptions.add(s.toUpperCase()));
        } else {
          client.subscriptions.add(msg.symbol.toUpperCase());
        }
        ws.send(JSON.stringify({ type: 'subscribed', symbols: [...client.subscriptions] }));
      }
      break;

    case 'unsubscribe':
      if (msg.symbol) {
        if (Array.isArray(msg.symbol)) {
          msg.symbol.forEach(s => client.subscriptions.delete(s.toUpperCase()));
        } else {
          client.subscriptions.delete(msg.symbol.toUpperCase());
        }
        ws.send(JSON.stringify({ type: 'unsubscribed', symbols: [...client.subscriptions] }));
      }
      break;

    case 'subscribe_all':
      // Subscribe to all available stocks
      Object.keys(BASE_PRICES).forEach(s => {
        if (!s.includes('.')) client.subscriptions.add(s);
      });
      ws.send(JSON.stringify({ type: 'subscribed', symbols: [...client.subscriptions] }));
      break;

    case 'unsubscribe_all':
      client.subscriptions.clear();
      ws.send(JSON.stringify({ type: 'unsubscribed', symbols: [] }));
      break;

    case 'auth':
      client.username = msg.username || null;
      ws.send(JSON.stringify({ type: 'auth_ok', username: client.username }));
      break;

    case 'ping':
      ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
      break;

    default:
      ws.send(JSON.stringify({ type: 'error', message: `Unknown message type: ${msg.type}` }));
  }
}

async function broadcastQuotes(wss) {
  const allSymbols = new Set();
  for (const [, client] of clients) {
    for (const sym of client.subscriptions) {
      allSymbols.add(sym);
    }
  }

  if (allSymbols.size === 0) return;

  const quotes = [];
  for (const symbol of allSymbols) {
    try {
      quotes.push(await generateQuote(symbol));
    } catch (e) {
      // skip failed symbols
    }
  }

  if (quotes.length === 0) return;

  for (const [ws, client] of clients) {
    if (ws.readyState === WebSocket.OPEN && client.subscriptions.size > 0) {
      const clientQuotes = quotes.filter(q => client.subscriptions.has(q.symbol));
      if (clientQuotes.length > 0) {
        ws.send(JSON.stringify({ type: 'quotes', data: clientQuotes }));
      }
    }
  }
}

async function broadcastMarketData(wss) {
  const indices = await generateIndexData();
  const sectors = generateSectorData();

  const indicesMsg = JSON.stringify({ type: 'indices', data: indices });
  const sectorsMsg = JSON.stringify({ type: 'sectors', data: sectors });

  for (const [ws] of clients) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(indicesMsg);
      ws.send(sectorsMsg);
    }
  }
}

module.exports = { initWebSocket };
