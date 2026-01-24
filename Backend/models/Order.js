const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
    customerId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Customer', 
        required: true 
    },
    date: { 
        type: Date, 
        required: true 
    },
    numberOfBricks: { 
        type: Number, 
        required: true 
    },
    totalAmount: { 
        type: Number, 
        required: true 
    },
    advancePaid: { 
        type: Number, 
        default: 0 
    },
    balanceAmount: { 
        type: Number, 
        required: true 
    },
    status: { 
        type: String, 
        enum: ['pending', 'partial', 'paid', 'scheduled', 'completed', 'closed'], 
        default: 'pending' 
    },
    // Scheduling fields
    driver: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee'
    },
    assistingWorkers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee'
    }],
    scheduledDate: {
        type: Date
    },
    scheduledTime: {
        type: String
    },
    // Completion fields
    travelExpenses: {
        type: Number,
        default: 0
    },
    paymentReceived: {
        type: Number,
        default: 0
    },
    paymentComment: {
        type: String
    },
    closedAt: {
        type: Date
    },
    companyId: {
        type: String,
        required: true,
        index: true
    },
    createdBy: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User' 
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Order', OrderSchema);
