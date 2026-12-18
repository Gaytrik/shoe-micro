const express = require('express');
const amqp = require('amqplib');

async function start() {
  const conn = await amqp.connect('amqp://rabbitmq');
  const ch = await conn.createChannel();
  await ch.assertQueue('order_placed');

  const app = express();
  app.use(express.json());

  app.post('/orders', (req, res) => {
    const order = { id: Date.now(), ...req.body };
    ch.sendToQueue('order_placed', Buffer.from(JSON.stringify(order)));
    res.status(201).json(order);
  });

  app.listen(3003, () => console.log('Order service on 3003'));
}

start();