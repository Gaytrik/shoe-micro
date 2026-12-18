const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const User = mongoose.model('User', new mongoose.Schema({
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
}));

async function start() {
  await mongoose.connect('mongodb://mongo:27017/userdb');
  await User.init();

  const app = express();
  app.get('/health', (req, res) => res.json({ status: 'ok' }));
  app.use(express.json());

  app.post('/auth/register', async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'Email aur password do' });
    if (await User.findOne({ email })) return res.status(409).json({ error: 'User pehle se hai' });
    await User.create({ email, password: await bcrypt.hash(password, 10) });
    res.status(201).json({ message: 'Register ho gaya' });
  });

  app.post('/auth/login', async (req, res) => {
    const { email, password } = req.body || {};
    const user = await User.findOne({ email: String(email) });
    if (!user || !(await bcrypt.compare(String(password), user.password))) {
      return res.status(401).json({ error: 'Galat email ya password' });
    }
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.json({ token });
  });

  app.listen(3001, () => console.log('User service on 3001'));
}

start();