const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

// Import routes
const authRoutes = require('./routes/auth');
const employeeRoutes = require('./routes/employees');
const customerRoutes = require('./routes/customers');
const vehicleRoutes = require('./routes/vehicles');
const shopRoutes = require('./routes/shops');
const analyticsRoutes = require('./routes/analytics');
const orderRoutes = require('./routes/orders');
const companyRoutes = require('./routes/companies');

// Import and start the salary scheduler
const { monthlySalaryCron } = require('./jobs/salaryScheduler');

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected successfully');
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/shops', shopRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/companies', companyRoutes);

// Health check route
app.get('/', (req, res) => {
  res.send('Backend API is running');
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});