const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const dropAllCollections = async () => {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    console.log('⚠️  WARNING: This will DROP ALL COLLECTIONS and reclaim disk space!');
    console.log('⚠️  This action cannot be undone!\n');

    // Get all collections
    const collections = await mongoose.connection.db.listCollections().toArray();
    
    if (collections.length === 0) {
      console.log('ℹ️  No collections found in the database');
    } else {
      console.log(`📊 Found ${collections.length} collections:\n`);
      
      for (const collection of collections) {
        console.log(`🗑️  Dropping collection: ${collection.name}`);
        await mongoose.connection.db.dropCollection(collection.name);
        console.log(`   ✅ Dropped: ${collection.name}`);
      }
      
      console.log('\n✅ All collections dropped successfully!');
      console.log('💾 Disk space should now be reclaimed in MongoDB Atlas');
    }

  } catch (error) {
    console.error('❌ Error dropping collections:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Disconnected from MongoDB');
    process.exit(0);
  }
};

// Run the script
dropAllCollections();
