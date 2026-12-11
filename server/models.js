const { Schema, model } = require('mongoose');

// People who use the app
const User = model('User', new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: String,
  role: { type: String, default: 'customer' }
}));

// Services on offer
const Service = model('Service', new Schema({ name: String, price: Number }));

// A customer's booking for a service
const Booking = model('Booking', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  service: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
  date: { type: Date, required: true },
  address: { type: String, required: true },
  status: { type: String, enum: ['pending', 'confirmed', 'completed', 'cancelled'], default: 'pending' }
}));

module.exports = { User, Service, Booking };