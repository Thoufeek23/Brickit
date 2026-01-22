# Database Utility Scripts

## 1. Clear Database (Delete Documents)

Deletes all data from the MongoDB database but keeps collections and indexes.

### Usage

```bash
cd Backend
node scripts/clearDatabase.js
```

### Note

- Deletes all documents but **doesn't reclaim disk space**
- Collections and indexes remain
- Faster operation

---

## 2. Drop All Collections (Reclaim Space)

Drops all collections completely and **reclaims disk space** in MongoDB Atlas.

### Usage

```bash
cd Backend
node scripts/dropAllCollections.js
```

### Note

- **Reclaims disk space** in MongoDB Atlas
- Removes collections, indexes, and metadata
- MongoDB will recreate collections automatically when you add new data

---

## ⚠️ Warning

Both scripts will **permanently delete all data** from your database:
- All users
- All employees
- All customers
- All vehicles
- All shops
- All transactions

**This action cannot be undone!**

## When to Use

- Clearing test data during development
- Resetting the database to start fresh
- Before importing new data
- **Use `dropAllCollections.js` to reclaim disk space**

## Safety

- The scripts show warnings before execution
- Only affects the database specified in your `.env` file
