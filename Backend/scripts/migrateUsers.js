const mongoose = require('mongoose');
const User = require('../models/User');
const Company = require('../models/Company');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/brickyard';

async function migrateUsers() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('Connected to MongoDB');

        console.log('\n📋 Starting user migration...\n');

        // Get all existing users
        const users = await User.find({});
        console.log(`Found ${users.length} existing users`);

        for (const user of users) {
            let updateData = {};
            let createCompany = false;

            // Check if user is Thoufeek23
            if (user.username.toLowerCase() === 'thoufeek23') {
                updateData.role = 'super_admin';
                updateData.approvalStatus = 'approved';
                console.log(`✓ Migrating ${user.username} as super_admin`);
            } else {
                // Check if user has companyId
                if (user.companyId) {
                    // Check if company exists
                    const companyExists = await Company.findOne({ companyId: user.companyId });
                    
                    if (!companyExists) {
                        // Create company for this user
                        createCompany = true;
                        updateData.role = 'company_admin';
                        updateData.approvalStatus = 'approved';
                        console.log(`✓ Migrating ${user.username} as company_admin with new company`);
                    } else {
                        updateData.role = 'user';
                        updateData.approvalStatus = 'approved';
                        console.log(`✓ Migrating ${user.username} as user in existing company`);
                    }
                } else {
                    // User without company - set as pending
                    updateData.role = 'pending';
                    updateData.approvalStatus = 'pending';
                    console.log(`✓ Migrating ${user.username} as pending (needs company selection)`);
                }
            }

            // Update user
            await User.findByIdAndUpdate(user._id, updateData);

            // Create company if needed
            if (createCompany) {
                const company = new Company({
                    name: `${user.name}'s Company`,
                    companyId: user.companyId,
                    adminUserId: user._id,
                    createdBy: 'migration'
                });
                await company.save();
                console.log(`  → Created company: ${company.name}`);
            }
        }

        console.log('\n✅ Migration completed successfully!');
        console.log('\nUser roles assigned:');
        const superAdmins = await User.countDocuments({ role: 'super_admin' });
        const companyAdmins = await User.countDocuments({ role: 'company_admin' });
        const regularUsers = await User.countDocuments({ role: 'user' });
        const pendingUsers = await User.countDocuments({ role: 'pending' });

        console.log(`  - Super Admins: ${superAdmins}`);
        console.log(`  - Company Admins: ${companyAdmins}`);
        console.log(`  - Regular Users: ${regularUsers}`);
        console.log(`  - Pending Users: ${pendingUsers}`);

        process.exit(0);
    } catch (err) {
        console.error('Error during migration:', err);
        process.exit(1);
    }
}

migrateUsers();
