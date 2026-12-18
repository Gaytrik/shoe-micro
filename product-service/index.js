const express = require('express');
const mongoose = require('mongoose');

const Product = mongoose.model('Product', new mongoose.Schema({
  id: { type: Number, unique: true },
  shoe: String,
  stock: Number,
}));

async function start() {
  await mongoose.connect('mongodb://mongo:27017/productdb');

  // sample data, sirf pehli baar insert hoga
  for (const p of [{ id: 1, shoe: 'Nike', stock: 5 }, { id: 2, shoe: 'Puma', stock: 0 }]) {
    await Product.updateOne({ id: p.id }, { $setOnInsert: p }, { upsert: true });
  }

  const app = express();

  app.get('/health', (req, res) => res.json({ status: 'ok' }));

  app.get('/products', async (req, res) => {
    res.json(await Product.find());
  });

  app.post('/products/:id/reserve', async (req, res) => {
    // check aur minus ek hi step mein
    const product = await Product.findOneAndUpdate(
      { id: Number(req.params.id), stock: { $gt: 0 } },
      { $inc: { stock: -1 } },
      { new: true }
    );
    if (!product) return res.status(409).json({ error: 'Out of stock ya product nahi mila' });
    res.json(product);
  });

  app.post('/products/:id/release', async (req, res) => {
    const product = await Product.findOneAndUpdate(
      { id: Number(req.params.id) },
      { $inc: { stock: 1 } },
      { new: true }
    );
    if (!product) return res.status(404).json({ error: 'Product nahi mila' });
    res.json(product);
  });

  app.listen(3002, () => console.log('Product service on 3002'));
}

start();