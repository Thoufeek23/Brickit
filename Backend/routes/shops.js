const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Shop = require('../models/Shop');
const Purchase = require('../models/Purchase');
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
        
        const { name, address, phone } = req.body;

        const shop = new Shop({
            name,
            address,
            phone,
            balance: 0,
            companyId: req.companyId
        });

        await shop.save();
        res.json(shop);
    } catch (err) {
        console.error('Error creating shop:', err);
        
        // Handle validation errors
        if (err.name === 'ValidationError') {
            const messages = Object.values(err.errors).map(e => e.message);
            return res.status(400).json({ msg: messages.join(', ') });
        }
        
        // Handle duplicate name error
        if (err.code === 11000) {
            return res.status(400).json({ msg: 'A shop with this name already exists in your company' });
        }
        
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
            { new: true, runValidators: true }
        );

        if (!shop) return res.status(404).json({ msg: "Shop not found" });
        
        res.json(shop);
    } catch (err) {
        console.error(err);
        
        // Handle validation errors
        if (err.name === 'ValidationError') {
            const messages = Object.values(err.errors).map(e => e.message);
            return res.status(400).json({ msg: messages.join(', ') });
        }
        
        // Handle duplicate name error
        if (err.code === 11000) {
            return res.status(400).json({ msg: 'A shop with this name already exists in your company' });
        }
        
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
            type: 'pay',
            amount,
            balanceBefore,
            balanceAfter: shop.balance,
            description: `Payment to shop by ${user.name}`,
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

// Add purchase for shop
router.post('/:id/purchases', auth, async (req, res) => {
    try {
        const { item, date, amount, orderedBy, username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get shop
        const shop = await Shop.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!shop) return res.status(404).json({ msg: "Shop not found" });
        
        // Create purchase
        const purchase = new Purchase({
            shopId: shop._id,
            item,
            date,
            amount,
            amountPaid: 0,
            isPaid: false,
            orderedBy: orderedBy || undefined,
            companyId: req.companyId,
            createdBy: user._id
        });
        await purchase.save();
        
        // Update shop balance (decrease - shop owes us money)
        const balanceBefore = shop.balance;
        shop.balance -= amount;
        await shop.save();
        
        // Create transaction
        const transaction = new Transaction({
            shopId: shop._id,
            type: 'purchase',
            amount,
            balanceBefore,
            balanceAfter: shop.balance,
            description: `Purchase: ${item} by ${user.name}`,
            companyId: req.companyId,
            createdBy: user._id
        });
        await transaction.save();
        
        res.json({ shop, purchase, transaction });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Get shop purchases
router.get('/:id/purchases', auth, async (req, res) => {
    try {
        const purchases = await Purchase.find({ shopId: req.params.id, companyId: req.companyId })
            .sort({ date: -1 })
            .populate('createdBy', 'name username')
            .populate('orderedBy', 'name');
        res.json(purchases);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Update purchase
router.put('/:id/purchases/:purchaseId', auth, async (req, res) => {
    try {
        const { item, date, amount, orderedBy, username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get shop and purchase
        const shop = await Shop.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!shop) return res.status(404).json({ msg: "Shop not found" });
        
        const purchase = await Purchase.findOne({ 
            _id: req.params.purchaseId, 
            shopId: shop._id, 
            companyId: req.companyId 
        });
        if (!purchase) return res.status(404).json({ msg: "Purchase not found" });
        
        // Calculate the difference in amount
        const oldAmount = purchase.amount;
        const newAmount = parseFloat(amount);
        const amountDifference = newAmount - oldAmount;
        
        // Update purchase
        purchase.item = item;
        purchase.date = date;
        purchase.amount = newAmount;
        purchase.orderedBy = orderedBy || undefined;
        await purchase.save();
        
        // Update shop balance if amount changed
        if (amountDifference !== 0) {
            const balanceBefore = shop.balance;
            shop.balance -= amountDifference; // Subtract because purchase means shop owes us
            await shop.save();
            
            // Create transaction for balance adjustment
            const transaction = new Transaction({
                shopId: shop._id,
                type: 'purchase',
                amount: Math.abs(amountDifference),
                balanceBefore,
                balanceAfter: shop.balance,
                description: `Adjusted purchase: ${item} by ${user.name} (${amountDifference > 0 ? '+' : ''}${amountDifference.toFixed(2)})`,
                companyId: req.companyId,
                createdBy: user._id
            });
            await transaction.save();
        }
        
        res.json({ purchase, shop });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Delete purchase
router.delete('/:id/purchases/:purchaseId', auth, async (req, res) => {
    try {
        const { username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get shop and purchase
        const shop = await Shop.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!shop) return res.status(404).json({ msg: "Shop not found" });
        
        const purchase = await Purchase.findOne({ 
            _id: req.params.purchaseId, 
            shopId: shop._id, 
            companyId: req.companyId 
        });
        if (!purchase) return res.status(404).json({ msg: "Purchase not found" });
        
        // Adjust shop balance (add back the purchase amount since we're removing the debt)
        const balanceBefore = shop.balance;
        shop.balance += purchase.amount - purchase.amountPaid; // Add back only unpaid amount
        await shop.save();
        
        // Create transaction for deletion
        const transaction = new Transaction({
            shopId: shop._id,
            type: 'receive',
            amount: purchase.amount - purchase.amountPaid,
            balanceBefore,
            balanceAfter: shop.balance,
            description: `Deleted purchase: ${purchase.item} by ${user.name}`,
            companyId: req.companyId,
            createdBy: user._id
        });
        await transaction.save();
        
        // Delete the purchase
        await Purchase.deleteOne({ _id: purchase._id });
        
        res.json({ msg: "Purchase deleted successfully", shop });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Pay for selected purchases
router.post('/:id/pay-purchases', auth, async (req, res) => {
    try {
        const { purchaseIds, username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get shop
        const shop = await Shop.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!shop) return res.status(404).json({ msg: "Shop not found" });
        
        // Get selected purchases
        const purchases = await Purchase.find({ 
            _id: { $in: purchaseIds }, 
            shopId: shop._id, 
            companyId: req.companyId 
        });
        
        let totalAmount = 0;
        const updatedPurchases = [];
        
        // Mark purchases as paid and calculate total
        for (const purchase of purchases) {
            const remaining = purchase.amount - purchase.amountPaid;
            totalAmount += remaining;
            purchase.amountPaid = purchase.amount;
            purchase.isPaid = true;
            await purchase.save();
            updatedPurchases.push(purchase);
        }
        
        // Update shop balance (increase - shop paid us)
        const balanceBefore = shop.balance;
        shop.balance += totalAmount;
        await shop.save();
        
        // Create transaction
        const transaction = new Transaction({
            shopId: shop._id,
            type: 'payment',
            amount: totalAmount,
            balanceBefore,
            balanceAfter: shop.balance,
            description: `Payment for ${purchases.length} purchase(s) by ${user.name}`,
            companyId: req.companyId,
            createdBy: user._id
        });
        await transaction.save();
        
        res.json({ shop, purchases: updatedPurchases, transaction });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

module.exports = router;
