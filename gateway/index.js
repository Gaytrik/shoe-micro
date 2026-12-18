const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
app.use(cors()); // sirf local learning ke liye

// har request ko ek unique ID do aur log karo
app.use((req, res, next) => {
  const id = req.headers['x-request-id'] || crypto.randomUUID();
  req.headers['x-request-id'] = id; // services tak yahi ID jayegi
  res.setHeader('x-request-id', id);
  console.log(`[${id}] ${req.method} ${req.url}`);
  next();
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// /orders ke liye login zaroori
app.use('/orders', (req, res, next) => {
  const token = (req.headers.authorization || '').split(' ')[1];
  try {
    jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Pehle login karo' });
  }
});

const routes = {
  '/auth': 'http://user-service:3001',
  '/products': 'http://product-service:3002',
  '/orders': 'http://order-service:3003',
};

for (const [path, target] of Object.entries(routes)) {
  app.use(createProxyMiddleware({ target, pathFilter: path }));
}

app.listen(3000, () => console.log('Gateway on 3000'));