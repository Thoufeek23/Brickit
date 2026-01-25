const mongoose = require('mongoose');
const Employee = require('../models/Employee');
const Customer = require('../models/Customer');
const Shop = require('../models/Shop');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/brickyard';

async function rebuildIndexes() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('Connected to MongoDB');

        console.log('\nDropping old indexes...');
        
        // Drop and rebuild Customer indexes
        try {
            await Customer.collection.dropIndexes();
            console.log('✓ Dropped Customer indexes');
        } catch (err) {
            console.log('Customer indexes already clean or don\'t exist');
        }

        // Drop and rebuild Employee indexes
        try {
            await Employee.collection.dropIndexes();
            console.log('✓ Dropped Employee indexes');
        } catch (err) {
            console.log('Employee indexes already clean or don\'t exist');
        }

        // Drop and rebuild Shop indexes
        try {
            await Shop.collection.dropIndexes();
            console.log('✓ Dropped Shop indexes');
        } catch (err) {
            console.log('Shop indexes already clean or don\'t exist');
        }

        console.log('\nCreating new indexes...');

        // Recreate indexes by syncing with models
        await Customer.syncIndexes();
        console.log('✓ Created Customer indexes (name + companyId unique)');

        await Employee.syncIndexes();
        console.log('✓ Created Employee indexes (name + companyId unique)');

        await Shop.syncIndexes();
        console.log('✓ Created Shop indexes (name + companyId unique)');

        console.log('\n✅ All indexes rebuilt successfully!');
        console.log('\nUnique constraints are now active:');
        console.log('- Customer names must be unique per company');
        console.log('- Employee names must be unique per company');
        console.log('- Shop names must be unique per company');
        
        process.exit(0);
    } catch (err) {
        console.error('Error rebuilding indexes:', err);
        process.exit(1);
    }
}

rebuildIndexes();
