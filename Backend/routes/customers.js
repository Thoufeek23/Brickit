const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Customer = require('../models/Customer');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const bcrypt = require('bcryptjs');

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

// Get all customers
router.get('/', async (req, res) => {
    try {
        const customers = await Customer.find().sort({ createdAt: -1 });
        res.json(customers);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Get single customer
router.get('/:id', async (req, res) => {
    try {
        const customer = await Customer.findById(req.params.id);
        if (!customer) return res.status(404).json({ msg: "Customer not found" });
        res.json(customer);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Create customer
router.post('/', async (req, res) => {
    try {
        console.log('Received customer data:', req.body);
        
        const { name, address, phone } = req.body;

        const customer = new Customer({
            name,
            address,
            phone,
            balance: 0
        });

        await customer.save();
        console.log('Customer saved successfully:', customer._id);
        res.json(customer);
    } catch (err) {
        console.error('Error creating customer:', err);
        res.status(500).json({ msg: err.message || "Server Error" });
    }
});

// Update customer
router.put('/:id', async (req, res) => {
    try {
        const { name, address, phone } = req.body;
        
        const updateData = {
            name,
            address,
            phone
        };
        
        const customer = await Customer.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true }
        );

        if (!customer) return res.status(404).json({ msg: "Customer not found" });
        res.json(customer);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Delete customer
router.delete('/:id', async (req, res) => {
    try {
        const customer = await Customer.findByIdAndDelete(req.params.id);
        if (!customer) return res.status(404).json({ msg: "Customer not found" });
        
        // Delete all transactions for this customer
        await Transaction.deleteMany({ customerId: req.params.id });
        
        res.json({ msg: "Customer deleted" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Verify pin
router.post('/verify-pin', async (req, res) => {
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

// Pay customer (customer gives money to us - reduces their balance)
router.post('/:id/pay', async (req, res) => {
    try {
        const { amount, username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get customer and update balance
        const customer = await Customer.findById(req.params.id);
        if (!customer) return res.status(404).json({ msg: "Customer not found" });
        
        const balanceBefore = customer.balance;
        customer.balance -= amount;
        await customer.save();
        
        // Create transaction
        const transaction = new Transaction({
            customerId: customer._id,
            type: 'pay',
            amount,
            balanceBefore,
            balanceAfter: customer.balance,
            description: `Payment received from customer by ${user.name}`,
            createdBy: user._id
        });
        await transaction.save();
        
        res.json({ customer, transaction });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Receive from customer (we give money/credit to customer - increases their balance)
router.post('/:id/receive', async (req, res) => {
    try {
        const { amount, username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get customer and update balance
        const customer = await Customer.findById(req.params.id);
        if (!customer) return res.status(404).json({ msg: "Customer not found" });
        
        const balanceBefore = customer.balance;
        customer.balance += amount;
        await customer.save();
        
        // Create transaction
        const transaction = new Transaction({
            customerId: customer._id,
            type: 'receive',
            amount,
            balanceBefore,
            balanceAfter: customer.balance,
            description: `Credit given to customer by ${user.name}`,
            createdBy: user._id
        });
        await transaction.save();
        
        res.json({ customer, transaction });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Get customer transactions
router.get('/:id/transactions', async (req, res) => {
    try {
        const transactions = await Transaction.find({ customerId: req.params.id })
            .sort({ createdAt: -1 })
            .populate('createdBy', 'name username');
        res.json(transactions);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

module.exports = router;
