const mongoose = require('mongoose');
const User = require('../models/User');
require('dotenv').config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/brickyard';

async function listUsers() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('Connected to MongoDB\n');

        const users = await User.find({}).select('-password -secretPin');
        
        console.log(`📋 Total Users: ${users.length}\n`);
        console.log('═══════════════════════════════════════════════════════════════════════════════');
        
        users.forEach((user, index) => {
            console.log(`\n${index + 1}. ${user.name} (@${user.username})`);
            console.log(`   Role: ${user.role}`);
            console.log(`   Status: ${user.approvalStatus}`);
            if (user.companyId) {
                console.log(`   Company ID: ${user.companyId}`);
            }
            if (user.requestedCompanyId) {
                console.log(`   Requested Company ID: ${user.requestedCompanyId}`);
            }
            console.log(`   Created: ${new Date(user.createdAt).toLocaleString()}`);
            console.log('   ───────────────────────────────────────────────────────────────────────────');
        });

        console.log('\n✅ User list completed!');
        
        // Summary by role
        const roleCount = {};
        users.forEach(user => {
            roleCount[user.role] = (roleCount[user.role] || 0) + 1;
        });
        
        console.log('\n📊 Summary by Role:');
        Object.entries(roleCount).forEach(([role, count]) => {
            console.log(`   ${role}: ${count}`);
        });

        process.exit(0);
    } catch (err) {
        console.error('Error listing users:', err);
        process.exit(1);
    }
}

listUsers();
