const express = require('express');
const amqp = require('amqplib');

const PRODUCT_URL = 'http://product-service:3002';

async function start() {
  const conn = await amqp.connect('amqp://rabbitmq');
  const ch = await conn.createChannel();
  await ch.assertQueue('order_placed');

  const app = express();
  app.use(express.json());

  app.post('/orders', async (req, res) => {
    const { productId } = req.body || {};
    let reserved = false;
    console.log(`[${req.headers['x-request-id']}] order request, productId=${productId}`);
    try {
      // Step 1: stock reserve
      const response = await fetch(`${PRODUCT_URL}/products/${productId}/reserve`, {
        method: 'POST',
        signal: AbortSignal.timeout(3000),
      });
      const data = await response.json();
      if (!response.ok) return res.status(response.status).json(data);
      reserved = true;

      // Step 2: order banao aur notification bhejo
      const order = { id: Date.now(), productId, shoe: data.shoe, status: 'CONFIRMED' };
      if (req.body.simulateFailure) throw new Error('test failure');
      ch.sendToQueue('order_placed', Buffer.from(JSON.stringify(order)));
      res.status(201).json(order);
    } catch (err) {
      // Compensation: stock wapas
      if (reserved) {
        await fetch(`${PRODUCT_URL}/products/${productId}/release`, { method: 'POST' })
          .catch(() => console.error('Release fail hua, manual check chahiye'));
      }
      res.status(503).json({ error: 'Order fail hua, stock wapas kar diya' });
    }
  });

  app.get('/health', (req, res) => res.json({ status: 'ok' }));

  app.listen(3003, () => console.log('Order service on 3003'));
}

start();