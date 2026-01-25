const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

// Import models
const User = require('../models/User');
const Employee = require('../models/Employee');
const Customer = require('../models/Customer');
const Vehicle = require('../models/Vehicle');
const Shop = require('../models/Shop');
const Transaction = require('../models/Transaction');
const Company = require('../models/Company');
const Order = require('../models/Order');

const clearDatabase = async () => {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    console.log('⚠️  WARNING: This will delete ALL data EXCEPT Thoufeek23 account!');
    console.log('⚠️  This action cannot be undone!\n');

    // Find Thoufeek23 user
    const thoufeek23 = await User.findOne({ username: { $regex: /^thoufeek23$/i } });
    
    if (thoufeek23) {
      console.log(`✅ Found Thoufeek23 account (${thoufeek23.username}) - will be preserved`);
    } else {
      console.log('⚠️  Thoufeek23 account not found - will delete all users');
    }

    // Delete all users except Thoufeek23
    console.log('\n🗑️  Deleting all users (except Thoufeek23)...');
    const usersDeleted = await User.deleteMany({ 
      username: { $not: { $regex: /^thoufeek23$/i } }
    });
    console.log(`   Deleted ${usersDeleted.deletedCount} users`);

    // Delete all companies
    console.log('🗑️  Deleting all companies...');
    const companiesDeleted = await Company.deleteMany({});
    console.log(`   Deleted ${companiesDeleted.deletedCount} companies`);

    // Delete all employees
    console.log('🗑️  Deleting all employees...');
    const employeesDeleted = await Employee.deleteMany({});
    console.log(`   Deleted ${employeesDeleted.deletedCount} employees`);

    // Delete all customers
    console.log('🗑️  Deleting all customers...');
    const customersDeleted = await Customer.deleteMany({});
    console.log(`   Deleted ${customersDeleted.deletedCount} customers`);

    // Delete all vehicles
    console.log('🗑️  Deleting all vehicles...');
    const vehiclesDeleted = await Vehicle.deleteMany({});
    console.log(`   Deleted ${vehiclesDeleted.deletedCount} vehicles`);

    // Delete all shops
    console.log('🗑️  Deleting all shops...');
    const shopsDeleted = await Shop.deleteMany({});
    console.log(`   Deleted ${shopsDeleted.deletedCount} shops`);

    // Delete all orders
    console.log('🗑️  Deleting all orders...');
    const ordersDeleted = await Order.deleteMany({});
    console.log(`   Deleted ${ordersDeleted.deletedCount} orders`);

    // Delete all transactions
    console.log('🗑️  Deleting all transactions...');
    const transactionsDeleted = await Transaction.deleteMany({});
    console.log(`   Deleted ${transactionsDeleted.deletedCount} transactions`);

    console.log('\n✅ Database cleared successfully!');
    console.log('📊 Summary:');
    console.log(`   Users deleted: ${usersDeleted.deletedCount}`);
    console.log(`   Companies deleted: ${companiesDeleted.deletedCount}`);
    console.log(`   Employees deleted: ${employeesDeleted.deletedCount}`);
    console.log(`   Customers deleted: ${customersDeleted.deletedCount}`);
    console.log(`   Vehicles deleted: ${vehiclesDeleted.deletedCount}`);
    console.log(`   Shops deleted: ${shopsDeleted.deletedCount}`);
    console.log(`   Orders deleted: ${ordersDeleted.deletedCount}`);
    console.log(`   Transactions deleted: ${transactionsDeleted.deletedCount}`);
    console.log(`   ─────────────────────────────────────`);
    console.log(`   Total records deleted: ${
      usersDeleted.deletedCount +
      companiesDeleted.deletedCount +
      employeesDeleted.deletedCount +
      customersDeleted.deletedCount +
      vehiclesDeleted.deletedCount +
      shopsDeleted.deletedCount +
      ordersDeleted.deletedCount +
      transactionsDeleted.deletedCount
    }`);
    
    if (thoufeek23) {
      console.log(`\n✅ Thoufeek23 account preserved`);
    }

  } catch (error) {
    console.error('❌ Error clearing database:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Disconnected from MongoDB');
    process.exit(0);
  }
};

// Run the script
clearDatabase();
