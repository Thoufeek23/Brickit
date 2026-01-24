const mongoose = require('mongoose');

const EmployeeSchema = new mongoose.Schema({
    name: { type: String, required: true },
    address: { type: String, required: true },
    phone: { type: String, required: true },
    type: { 
        type: String, 
        enum: ['Manager', 'Loadman', 'Sithal', 'Adukkal', 'Machine Worker', 'Custom'],
        required: true 
    },
    customType: { type: String }, // Used when type is 'Custom'
    supportingDocuments: [{ 
        filename: String,
        originalName: String,
        path: String,
        uploadDate: { type: Date, default: Date.now }
    }],
    dateOfJoining: { type: Date, required: true },
    baseSalary: { type: Number, required: true },
    balance: { type: Number, default: 0 },
    companyId: { type: String, required: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Employee', EmployeeSchema);
