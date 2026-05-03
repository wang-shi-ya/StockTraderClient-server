const pool = require('../config/db');
const crypto = require('crypto');

function generateOrderId() {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

const orderService = {
  async placeOrder(username, symbol, side, quantity, price, ip = '0.0.0.0') {
    if (!symbol || !symbol.trim()) {
      return { success: false, message: '股票代码不能为空' };
    }
    if (!quantity || quantity <= 0) {
      return { success: false, message: '数量必须大于0' };
    }
    if (!price || price <= 0) {
      return { success: false, message: '价格必须大于0' };
    }

    const isSell = side === '卖出' || side === 'Sell' || side === 'sell';
    const sideLabel = isSell ? '卖出' : '买入';
    const sym = symbol.trim().toUpperCase();
    const qty = parseInt(quantity, 10);
    const prc = parseFloat(price);

    const conn = await pool.getConnection();
    try {
      // Check position for sell orders
      if (isSell) {
        const [positions] = await conn.query(
          'SELECT quantity FROM positions WHERE username = ? AND symbol = ?',
          [username, sym]
        );
        const currentQty = positions.length > 0 ? positions[0].quantity : 0;
        if (currentQty < qty) {
          return { success: false, message: `持仓不足，当前持仓：${currentQty}，卖出数量：${qty}` };
        }
      }

      const orderId = generateOrderId();
      const now = new Date();

      // Insert order with status 'New'
      await conn.query(
        'INSERT INTO orders (order_id, username, symbol, side, quantity, price, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [orderId, username, sym, sideLabel, qty, prc, 'New', now]
      );

      // Add system log
      await conn.query(
        'INSERT INTO system_logs (operator, operation_type, ip_address) VALUES (?, ?, ?)',
        [username, `用户下单 - ${sideLabel} ${sym} ${qty}股 @ ${prc}`, ip]
      );

      const order = {
        orderId,
        username,
        symbol: sym,
        side: sideLabel,
        quantity: qty,
        price: prc,
        status: 'New',
        createdAt: now.toISOString(),
      };

      return { success: true, message: '下单成功', order };
    } finally {
      conn.release();
    }
  },

  async fillOrder(username, orderId, ip = '0.0.0.0') {
    const conn = await pool.getConnection();
    try {
      // Get the order
      const [orders] = await conn.query(
        'SELECT * FROM orders WHERE order_id = ? AND username = ? AND status = ?',
        [orderId, username, 'New']
      );
      if (orders.length === 0) {
        return { success: false, message: '订单不存在或已处理' };
      }

      const order = orders[0];
      const isSell = order.side === '卖出';
      const totalAmount = order.quantity * order.price;

      // Get account balance
      const [balances] = await conn.query(
        'SELECT ab.id, ab.available_cash FROM account_balances ab JOIN users u ON ab.user_id = u.id WHERE u.username = ?',
        [username]
      );

      if (balances.length === 0) {
        return { success: false, message: '账户不存在' };
      }

      const balanceId = balances[0].id;
      const availableCash = Number(balances[0].available_cash);

      if (isSell) {
        // Check position for sell orders
        const [positions] = await conn.query(
          'SELECT quantity FROM positions WHERE username = ? AND symbol = ?',
          [username, order.symbol]
        );
        const currentQty = positions.length > 0 ? positions[0].quantity : 0;
        if (currentQty < order.quantity) {
          return { success: false, message: `持仓不足，当前持仓：${currentQty}，卖出数量：${order.quantity}` };
        }

        // Add cash for sell
        const newCash = availableCash + totalAmount;
        await conn.query(
          'UPDATE account_balances SET available_cash = ? WHERE id = ?',
          [newCash, balanceId]
        );

        // Insert transaction record
        await conn.query(
          'INSERT INTO transactions (user_id, type, amount, balance_before, balance_after, description) SELECT u.id, ?, ?, ?, ?, ? FROM users u WHERE u.username = ?',
          ['卖出', totalAmount, availableCash, newCash, `卖出 ${order.symbol} ${order.quantity}股 @ ${order.price}`, username]
        );
      } else {
        // Check sufficient funds for buy
        if (availableCash < totalAmount) {
          return { success: false, message: `可用资金不足，当前余额：${availableCash.toFixed(2)}，需要：${totalAmount.toFixed(2)}` };
        }

        // Deduct cash for buy
        const newCash = availableCash - totalAmount;
        await conn.query(
          'UPDATE account_balances SET available_cash = ? WHERE id = ?',
          [newCash, balanceId]
        );

        // Insert transaction record
        await conn.query(
          'INSERT INTO transactions (user_id, type, amount, balance_before, balance_after, description) SELECT u.id, ?, ?, ?, ?, ? FROM users u WHERE u.username = ?',
          ['买入', -totalAmount, availableCash, newCash, `买入 ${order.symbol} ${order.quantity}股 @ ${order.price}`, username]
        );
      }

      // Update order status to Filled
      await conn.query(
        "UPDATE orders SET status = 'Filled' WHERE order_id = ?",
        [orderId]
      );

      // Insert trade record
      await conn.query(
        'INSERT INTO trades (order_id, username, symbol, side, quantity, price) VALUES (?, ?, ?, ?, ?, ?)',
        [orderId, username, order.symbol, order.side, order.quantity, order.price]
      );

      // Update positions
      if (isSell) {
        const [positions] = await conn.query(
          'SELECT quantity, avg_price FROM positions WHERE username = ? AND symbol = ?',
          [username, order.symbol]
        );
        const oldQty = positions[0].quantity;
        const oldAvg = positions[0].avg_price;
        const newQty = oldQty - order.quantity;

        if (newQty <= 0) {
          await conn.query('DELETE FROM positions WHERE username = ? AND symbol = ?', [username, order.symbol]);
        } else {
          await conn.query(
            'UPDATE positions SET quantity = ?, avg_price = ? WHERE username = ? AND symbol = ?',
            [newQty, oldAvg, username, order.symbol]
          );
        }
      } else {
        const [positions] = await conn.query(
          'SELECT quantity, avg_price FROM positions WHERE username = ? AND symbol = ?',
          [username, order.symbol]
        );

        if (positions.length === 0) {
          await conn.query(
            'INSERT INTO positions (username, symbol, quantity, avg_price) VALUES (?, ?, ?, ?)',
            [username, order.symbol, order.quantity, order.price]
          );
        } else {
          const oldQty = positions[0].quantity;
          const oldAvg = positions[0].avg_price;
          const newQty = oldQty + order.quantity;
          const newAvg = (oldQty * oldAvg + order.quantity * order.price) / newQty;
          await conn.query(
            'UPDATE positions SET quantity = ?, avg_price = ? WHERE username = ? AND symbol = ?',
            [newQty, newAvg, username, order.symbol]
          );
        }
      }

      // Add system log
      await conn.query(
        'INSERT INTO system_logs (operator, operation_type, ip_address) VALUES (?, ?, ?)',
        [username, `订单成交 - ${order.side} ${order.symbol} ${order.quantity}股 @ ${order.price}`, ip]
      );

      return { success: true, message: '成交成功', order: { ...order, status: 'Filled' } };
    } finally {
      conn.release();
    }
  },

  async cancelOrder(username, orderId) {
    const conn = await pool.getConnection();
    try {
      // Only cancel if order is still 'New'
      const [result] = await conn.query(
        "UPDATE orders SET status = 'Canceled' WHERE order_id = ? AND username = ? AND status = 'New'",
        [orderId, username]
      );
      if (result.affectedRows === 0) {
        return { success: false, message: '订单不存在或已成交，无法撤销' };
      }
      return { success: true, message: '撤销成功' };
    } finally {
      conn.release();
    }
  },

  async getOrderHistory(username, limit = 100) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        'SELECT order_id, symbol, side, quantity, price, status, created_at FROM orders WHERE username = ? ORDER BY created_at DESC LIMIT ?',
        [username, limit]
      );

      return rows.map(r => ({
        orderId: r.order_id,
        symbol: r.symbol,
        side: r.side,
        quantity: r.quantity,
        price: r.price,
        status: r.status,
        createdAt: r.created_at,
      }));
    } finally {
      conn.release();
    }
  },

  async getPositions(username) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        'SELECT symbol, quantity, avg_price FROM positions WHERE username = ?',
        [username]
      );

      return rows.map(r => ({
        symbol: r.symbol,
        quantity: r.quantity,
        averagePrice: r.avg_price,
        currentPrice: 0, // Will be updated with real-time quotes
        profitLoss: 0,
        profitLossPercent: 0,
      }));
    } finally {
      conn.release();
    }
  },
};

module.exports = orderService;
