const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Shop = require('../models/Shop');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const auth = require('../middleware/auth');

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = 'uploads/documents';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({ storage: storage });

// Get all shops
router.get('/', auth, async (req, res) => {
    try {
        const shops = await Shop.find({ companyId: req.companyId }).sort({ createdAt: -1 });
        res.json(shops);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Get single shop
router.get('/:id', auth, async (req, res) => {
    try {
        const shop = await Shop.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!shop) return res.status(404).json({ msg: "Shop not found" });
        res.json(shop);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Create shop
router.post('/', auth, async (req, res) => {
    try {
        console.log('Received shop data:', req.body);
        
        const { name, address, phone } = req.body;

        const shop = new Shop({
            name,
            address,
            phone,
            balance: 0,
            companyId: req.companyId
        });

        await shop.save();
        console.log('Shop saved successfully:', shop._id);
        res.json(shop);
    } catch (err) {
        console.error('Error creating shop:', err);
        res.status(500).json({ msg: err.message || "Server Error" });
    }
});

// Update shop
router.put('/:id', auth, async (req, res) => {
    try {
        const { name, address, phone } = req.body;
        
        const updateData = {
            name,
            address,
            phone
        };

        const shop = await Shop.findOneAndUpdate(
            { _id: req.params.id, companyId: req.companyId },
            { $set: updateData },
            { new: true }
        );

        if (!shop) return res.status(404).json({ msg: "Shop not found" });
        
        res.json(shop);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Delete shop
router.delete('/:id', auth, async (req, res) => {
    try {
        const shop = await Shop.findOneAndDelete({ _id: req.params.id, companyId: req.companyId });
        if (!shop) return res.status(404).json({ msg: "Shop not found" });
        
        // Delete all transactions for this shop
        await Transaction.deleteMany({ shopId: req.params.id, companyId: req.companyId });
        
        res.json({ msg: "Shop deleted" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Verify pin
router.post('/verify-pin', auth, async (req, res) => {
    try {
        const { username, secretPin } = req.body;
        
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        res.json({ msg: "Pin verified" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Pay shop (shop gives money to us - reduces their balance)
router.post('/:id/pay', auth, async (req, res) => {
    try {
        const { amount, username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get shop and update balance
        const shop = await Shop.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!shop) return res.status(404).json({ msg: "Shop not found" });
        
        const balanceBefore = shop.balance;
        shop.balance -= amount;
        await shop.save();
        
        // Create transaction
        const transaction = new Transaction({
            shopId: shop._id,
            type: 'pay',
            amount,
            balanceBefore,
            balanceAfter: shop.balance,
            description: `Payment received from shop by ${user.name}`,
            companyId: req.companyId,
            createdBy: user._id
        });
        await transaction.save();
        
        res.json({ shop, transaction });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Receive from shop (we give money/credit to shop - increases their balance)
router.post('/:id/receive', auth, async (req, res) => {
    try {
        const { amount, username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get shop and update balance
        const shop = await Shop.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!shop) return res.status(404).json({ msg: "Shop not found" });
        
        const balanceBefore = shop.balance;
        shop.balance += amount;
        await shop.save();
        
        // Create transaction
        const transaction = new Transaction({
            shopId: shop._id,
            type: 'receive',
            amount,
            balanceBefore,
            balanceAfter: shop.balance,
            description: `Credit given to shop by ${user.name}`,
            companyId: req.companyId,
            createdBy: user._id
        });
        await transaction.save();
        
        res.json({ shop, transaction });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Get shop transactions
router.get('/:id/transactions', auth, async (req, res) => {
    try {
        const transactions = await Transaction.find({ shopId: req.params.id, companyId: req.companyId })
            .sort({ createdAt: -1 })
            .populate('createdBy', 'name username');
        res.json(transactions);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

module.exports = router;
