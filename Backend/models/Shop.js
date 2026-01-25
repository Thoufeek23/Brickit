const mongoose = require('mongoose');

const ShopSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    address: {
        type: String,
        required: true
    },
    phone: {
        type: String,
        required: true,
        validate: {
            validator: function(v) {
                return v && v.replace(/\D/g, '').length === 10;
            },
            message: 'Phone number must be exactly 10 digits'
        }
    },
    balance: {
        type: Number,
        default: 0
    },
    companyId: {
        type: String,
        required: true,
        index: true
    }
}, {
    timestamps: true
});

// Ensure name is unique per company
ShopSchema.index({ name: 1, companyId: 1 }, { unique: true });

module.exports = mongoose.model('Shop', ShopSchema);
