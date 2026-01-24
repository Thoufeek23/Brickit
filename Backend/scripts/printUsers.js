const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

// Import User model
const User = require('../models/User');

const printUsers = async () => {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    console.log('👥 Fetching all users from database...\n');
    const users = await User.find({});

    if (users.length === 0) {
      console.log('ℹ️  No users found in the database.');
    } else {
      console.log(`📊 Total Users: ${users.length}\n`);
      console.log('═'.repeat(80));
      
      users.forEach((user, index) => {
        console.log(`\n👤 User #${index + 1}`);
        console.log('─'.repeat(80));
        console.log(`   ID:           ${user._id}`);
        console.log(`   Name:         ${user.name}`);
        console.log(`   Username:     ${user.username}`);
        console.log(`   Password:     ${user.password} (hashed)`);
        console.log(`   Secret Pin:   ${user.secretPin} (hashed)`);
        console.log(`   Created At:   ${user.createdAt || 'N/A'}`);
        console.log(`   Updated At:   ${user.updatedAt || 'N/A'}`);
        console.log('─'.repeat(80));
      });
      
      console.log('\n' + '═'.repeat(80));
      console.log(`✅ Total: ${users.length} user(s) displayed`);
    }

  } catch (error) {
    console.error('❌ Error fetching users:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed.');
    process.exit(0);
  }
};

// Run the script
printUsers();
