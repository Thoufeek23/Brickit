const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    secretPin: { type: String, required: true }, // Stored as a hash for security
    companyId: { type: String, required: true } // Unique identifier for each company/user's data
}, {
    timestamps: true
});

module.exports = mongoose.model('User', UserSchema);