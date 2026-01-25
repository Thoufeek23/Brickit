const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    secretPin: { type: String, required: true }, // Stored as a hash for security
    companyId: { type: String }, // Unique identifier for each company/user's data
    role: {
        type: String,
        enum: ['super_admin', 'company_admin', 'user', 'pending'],
        default: 'pending'
    },
    approvalStatus: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },
    requestedCompanyId: { type: String }, // Company user wants to join
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },
    isFirstLogin: { type: Boolean, default: false }, // Track if user needs to change credentials
    createdBySuperAdmin: { type: Boolean, default: false }, // Track if created by super admin
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' } // Link to employee record
}, {
    timestamps: true
});

module.exports = mongoose.model('User', UserSchema);