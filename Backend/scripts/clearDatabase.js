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

const clearDatabase = async () => {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    console.log('⚠️  WARNING: This will delete ALL data from the database!');
    console.log('⚠️  This action cannot be undone!\n');

    // Delete all documents from each collection
    console.log('🗑️  Deleting all users...');
    const usersDeleted = await User.deleteMany({});
    console.log(`   Deleted ${usersDeleted.deletedCount} users`);

    console.log('🗑️  Deleting all employees...');
    const employeesDeleted = await Employee.deleteMany({});
    console.log(`   Deleted ${employeesDeleted.deletedCount} employees`);

    console.log('🗑️  Deleting all customers...');
    const customersDeleted = await Customer.deleteMany({});
    console.log(`   Deleted ${customersDeleted.deletedCount} customers`);

    console.log('🗑️  Deleting all vehicles...');
    const vehiclesDeleted = await Vehicle.deleteMany({});
    console.log(`   Deleted ${vehiclesDeleted.deletedCount} vehicles`);

    console.log('🗑️  Deleting all shops...');
    const shopsDeleted = await Shop.deleteMany({});
    console.log(`   Deleted ${shopsDeleted.deletedCount} shops`);

    console.log('🗑️  Deleting all transactions...');
    const transactionsDeleted = await Transaction.deleteMany({});
    console.log(`   Deleted ${transactionsDeleted.deletedCount} transactions`);

    console.log('\n✅ Database cleared successfully!');
    console.log('📊 Summary:');
    console.log(`   Total records deleted: ${
      usersDeleted.deletedCount +
      employeesDeleted.deletedCount +
      customersDeleted.deletedCount +
      vehiclesDeleted.deletedCount +
      shopsDeleted.deletedCount +
      transactionsDeleted.deletedCount
    }`);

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
