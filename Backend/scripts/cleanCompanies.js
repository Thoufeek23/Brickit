const mongoose = require('mongoose');
require('dotenv').config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/brickyard';

async function cleanCompanies() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('Connected to MongoDB');

        const db = mongoose.connection.db;
        
        // Drop companies collection
        try {
            await db.collection('companies').drop();
            console.log('✓ Dropped companies collection');
        } catch (err) {
            if (err.code === 26) {
                console.log('Companies collection does not exist');
            } else {
                throw err;
            }
        }

        console.log('\n✅ Cleanup completed!');
        process.exit(0);
    } catch (err) {
        console.error('Error during cleanup:', err);
        process.exit(1);
    }
}

cleanCompanies();
