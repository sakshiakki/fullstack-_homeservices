require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Service, Booking } = require('./models');
const auth = require('./auth');

const app = express();
app.use(cors(), express.json());

const sign = (u) => jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: '7d' });

// Create an account
app.post('/api/signup', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || typeof password !== 'string' || password.length < 8)
    return res.status(400).json({ error: 'Fill all fields (password 8+ characters)' });
  if (await User.findOne({ email: String(email).toLowerCase() }))
    return res.status(400).json({ error: 'Email already used' });
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: sign(user) });
});

// Log in
app.post('/api/login', async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email).toLowerCase() });
  if (!user || !(await bcrypt.compare(String(req.body.password), user.passwordHash)))
    return res.status(401).json({ error: 'Wrong email or password' });
  res.json({ token: sign(user), role: user.role });
});

// List services
app.get('/api/services', async (req, res) => res.json(await Service.find()));

// Book a service
app.post('/api/bookings', auth, async (req, res) => {
  const { service, date, address } = req.body;
  if (!(new Date(date) > new Date()) || !address || !mongoose.isValidObjectId(service) || !(await Service.exists({ _id: service })))
    return res.status(400).json({ error: 'Check service, future date and address' });
  res.status(201).json(await Booking.create({ user: req.user.id, service, date, address }));
});

// Customers see their own bookings, admin sees all
app.get('/api/bookings', auth, async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { user: req.user.id };
  res.json(await Booking.find(filter).populate('service'));
});

// Admin changes booking status
app.patch('/api/bookings/:id', auth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  res.json(await Booking.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true }));
});

// Connect to the database, add sample services once, start the server
mongoose.connect(process.env.MONGO_URI).then(async () => {
  if (!(await Service.countDocuments()))
    await Service.create([{ name: 'Plumbing', price: 300 }, { name: 'Electrician', price: 350 }, { name: 'Cleaning', price: 500 }]);
  app.listen(8000, () => console.log('Server running on port 8000'));
}).catch(console.error);