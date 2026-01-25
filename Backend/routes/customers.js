const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Customer = require('../models/Customer');
const Transaction = require('../models/Transaction');
const Order = require('../models/Order');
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

// Get all customers
router.get('/', auth, async (req, res) => {
    try {
        const customers = await Customer.find({ companyId: req.companyId }).sort({ createdAt: -1 });
        res.json(customers);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Get single customer
router.get('/:id', auth, async (req, res) => {
    try {
        const customer = await Customer.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!customer) return res.status(404).json({ msg: "Customer not found" });
        res.json(customer);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Create customer
router.post('/', auth, async (req, res) => {
    try {
        
        const { name, address, phone } = req.body;

        const customer = new Customer({
            name,
            address,
            phone,
            balance: 0,
            companyId: req.companyId
        });

        await customer.save();
        res.json(customer);
    } catch (err) {
        console.error('Error creating customer:', err);
        
        // Handle validation errors
        if (err.name === 'ValidationError') {
            const messages = Object.values(err.errors).map(e => e.message);
            return res.status(400).json({ msg: messages.join(', ') });
        }
        
        // Handle duplicate name error
        if (err.code === 11000) {
            return res.status(400).json({ msg: 'A customer with this name already exists in your company' });
        }
        
        res.status(500).json({ msg: err.message || "Server Error" });
    }
});

// Update customer
router.put('/:id', auth, async (req, res) => {
    try {
        const { name, address, phone } = req.body;
        
        const updateData = {
            name,
            address,
            phone
        };
        
        const customer = await Customer.findOneAndUpdate(
            { _id: req.params.id, companyId: req.companyId },
            updateData,
            { new: true, runValidators: true }
        );

        if (!customer) return res.status(404).json({ msg: "Customer not found" });
        res.json(customer);
    } catch (err) {
        console.error(err);
        
        // Handle validation errors
        if (err.name === 'ValidationError') {
            const messages = Object.values(err.errors).map(e => e.message);
            return res.status(400).json({ msg: messages.join(', ') });
        }
        
        // Handle duplicate name error
        if (err.code === 11000) {
            return res.status(400).json({ msg: 'A customer with this name already exists in your company' });
        }
        
        res.status(500).json({ msg: "Server Error" });
    }
});

// Delete customer
router.delete('/:id', auth, async (req, res) => {
    try {
        const customer = await Customer.findOneAndDelete({ _id: req.params.id, companyId: req.companyId });
        if (!customer) return res.status(404).json({ msg: "Customer not found" });
        
        // Delete all transactions for this customer
        await Transaction.deleteMany({ customerId: req.params.id, companyId: req.companyId });
        
        res.json({ msg: "Customer deleted" });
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

// Pay customer (customer gives money to us - reduces their balance)
router.post('/:id/pay', auth, async (req, res) => {
    try {
        const { amount, username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get customer and update balance
        const customer = await Customer.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!customer) return res.status(404).json({ msg: "Customer not found" });
        
        const balanceBefore = customer.balance;
        customer.balance -= amount;
        await customer.save();
        
        // Update orders with outstanding balance (oldest first)
        let remainingAmount = amount;
        const ordersWithBalance = await Order.find({ 
            customerId: customer._id,
            companyId: req.companyId,
            balanceAmount: { $gt: 0 }
        }).sort({ date: 1 }); // Oldest orders first
        
        for (const order of ordersWithBalance) {
            if (remainingAmount <= 0) break;
            
            const paymentForOrder = Math.min(remainingAmount, order.balanceAmount);
            order.balanceAmount -= paymentForOrder;
            order.advancePaid += paymentForOrder;
            
            // Update order status
            if (order.balanceAmount === 0) {
                order.status = 'paid';
            } else if (order.advancePaid > 0) {
                order.status = 'partial';
            }
            
            await order.save();
            remainingAmount -= paymentForOrder;
        }
        
        // Create transaction
        const transaction = new Transaction({
            customerId: customer._id,
            type: 'pay',
            amount,
            balanceBefore,
            balanceAfter: customer.balance,
            description: `Payment received from customer by ${user.name}`,
            companyId: req.companyId,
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
router.post('/:id/receive', auth, async (req, res) => {
    try {
        const { amount, username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get customer and update balance
        const customer = await Customer.findOne({ _id: req.params.id, companyId: req.companyId });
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
            companyId: req.companyId,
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
router.get('/:id/transactions', auth, async (req, res) => {
    try {
        const transactions = await Transaction.find({ customerId: req.params.id, companyId: req.companyId })
            .sort({ createdAt: -1 })
            .populate('createdBy', 'name username');
        res.json(transactions);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Delete transaction
router.delete('/:id/transactions/:transactionId', auth, async (req, res) => {
    try {
        const { username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get transaction
        const transaction = await Transaction.findOne({ _id: req.params.transactionId, companyId: req.companyId });
        if (!transaction) return res.status(404).json({ msg: "Transaction not found" });
        
        // Get customer
        const customer = await Customer.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!customer) return res.status(404).json({ msg: "Customer not found" });
        
        // Reverse the transaction effect on balance
        if (transaction.type === 'pay') {
            // If it was a payment (customer gave us money), add it back to their balance
            customer.balance += transaction.amount;
        } else if (transaction.type === 'receive') {
            // If it was a credit (we gave them credit), subtract it from their balance
            customer.balance -= transaction.amount;
        }
        
        await customer.save();
        
        // Delete the transaction
        await Transaction.findByIdAndDelete(req.params.transactionId);
        
        res.json({ msg: "Transaction deleted", customer });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Add order for customer
router.post('/:id/orders', auth, async (req, res) => {
    try {
        const { date, numberOfBricks, totalAmount, advancePaid, username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get customer
        const customer = await Customer.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!customer) return res.status(404).json({ msg: "Customer not found" });
        
        const balanceAmount = totalAmount - advancePaid;
        
        // Create order
        const order = new Order({
            customerId: customer._id,
            date,
            numberOfBricks,
            totalAmount,
            advancePaid,
            balanceAmount,
            status: balanceAmount === 0 ? 'paid' : (advancePaid > 0 ? 'partial' : 'pending'),
            companyId: req.companyId,
            createdBy: user._id
        });
        await order.save();
        
        // Update customer balance (positive means customer owes us)
        const balanceBefore = customer.balance;
        customer.balance += balanceAmount;
        await customer.save();
        
        // Create transaction for the order
        const transaction = new Transaction({
            customerId: customer._id,
            orderId: order._id,
            type: 'receive',
            amount: totalAmount,
            balanceBefore,
            balanceAfter: customer.balance,
            description: `Order created: ${numberOfBricks} bricks, Total: ₹${totalAmount}, Advance: ₹${advancePaid}`,
            companyId: req.companyId,
            createdBy: user._id
        });
        await transaction.save();
        
        // If advance was paid, create a payment transaction
        if (advancePaid > 0) {
            const paymentTransaction = new Transaction({
                customerId: customer._id,
                orderId: order._id,
                type: 'pay',
                amount: advancePaid,
                balanceBefore: customer.balance,
                balanceAfter: customer.balance,
                description: `Advance payment for order (${numberOfBricks} bricks)`,
                companyId: req.companyId,
                createdBy: user._id
            });
            await paymentTransaction.save();
        }
        
        res.json({ order, customer });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Get customer orders
router.get('/:id/orders', auth, async (req, res) => {
    try {
        const orders = await Order.find({ customerId: req.params.id, companyId: req.companyId })
            .sort({ createdAt: -1 });
        res.json(orders);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Pay for specific order
router.post('/:id/orders/:orderId/pay', auth, async (req, res) => {
    try {
        const { amount, username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get order and customer
        const order = await Order.findOne({ _id: req.params.orderId, companyId: req.companyId });
        if (!order) return res.status(404).json({ msg: "Order not found" });
        
        const customer = await Customer.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!customer) return res.status(404).json({ msg: "Customer not found" });
        
        // Check if payment amount is valid
        if (amount > order.balanceAmount) {
            return res.status(400).json({ msg: "Payment amount exceeds order balance" });
        }
        
        // Update order
        order.balanceAmount -= amount;
        order.advancePaid += amount;
        order.status = order.balanceAmount === 0 ? 'paid' : 'partial';
        await order.save();
        
        // Update customer balance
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
            description: `Payment for order (${order.numberOfBricks} bricks) by ${user.name}`,
            companyId: req.companyId,
            createdBy: user._id
        });
        await transaction.save();
        
        res.json({ order, customer, transaction });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Update order
router.put('/:id/orders/:orderId', auth, async (req, res) => {
    try {
        const { date, numberOfBricks, totalAmount, advancePaid, username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get order and customer
        const order = await Order.findOne({ _id: req.params.orderId, companyId: req.companyId });
        if (!order) return res.status(404).json({ msg: "Order not found" });
        
        // Prevent editing of closed/delivered orders
        if (order.status === 'closed') {
            return res.status(400).json({ msg: "Cannot edit a completed delivery order" });
        }
        
        // Prevent editing of fully paid orders
        if (order.balanceAmount === 0) {
            return res.status(400).json({ msg: "Cannot edit a fully paid order" });
        }
        
        const customer = await Customer.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!customer) return res.status(404).json({ msg: "Customer not found" });
        
        // Delete old order transactions
        const oldTransactions = await Transaction.find({ orderId: req.params.orderId, companyId: req.companyId });
        for (const trans of oldTransactions) {
            // Reverse the transaction effect on balance
            if (trans.type === 'pay') {
                customer.balance += trans.amount;
            } else if (trans.type === 'receive') {
                customer.balance -= trans.amount;
            }
        }
        await Transaction.deleteMany({ orderId: req.params.orderId, companyId: req.companyId });
        
        // Update order
        order.date = date;
        order.numberOfBricks = numberOfBricks;
        order.totalAmount = totalAmount;
        order.advancePaid = advancePaid;
        order.balanceAmount = parseFloat(totalAmount) - parseFloat(advancePaid);
        order.status = order.balanceAmount === 0 ? 'paid' : (advancePaid > 0 ? 'partial' : 'pending');
        await order.save();
        
        // Update customer balance: Add totalAmount (credit given), subtract advancePaid (payment received)
        const balanceBefore = customer.balance;
        customer.balance += parseFloat(totalAmount) - parseFloat(advancePaid);
        await customer.save();
        
        const transaction = new Transaction({
            customerId: customer._id,
            orderId: order._id,
            type: 'receive',
            amount: parseFloat(totalAmount),
            balanceBefore,
            balanceAfter: balanceBefore + parseFloat(totalAmount),
            description: `Order updated: ${numberOfBricks} bricks, Total: ₹${totalAmount}, Advance: ₹${advancePaid}`,
            companyId: req.companyId,
            createdBy: user._id
        });
        await transaction.save();
        
        // If advance was paid, create a payment transaction
        if (parseFloat(advancePaid) > 0) {
            const paymentTransaction = new Transaction({
                customerId: customer._id,
                orderId: order._id,
                type: 'pay',
                amount: parseFloat(advancePaid),
                balanceBefore: balanceBefore + parseFloat(totalAmount),
                balanceAfter: customer.balance,
                description: `Advance payment for order (${numberOfBricks} bricks)`,
                companyId: req.companyId,
                createdBy: user._id
            });
            await paymentTransaction.save();
        }
        
        res.json({ order, customer });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Delete order
router.delete('/:id/orders/:orderId', auth, async (req, res) => {
    try {
        const { username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get order and customer
        const order = await Order.findOne({ _id: req.params.orderId, companyId: req.companyId });
        if (!order) return res.status(404).json({ msg: "Order not found" });
        
        // Prevent deletion of closed/delivered orders
        if (order.status === 'closed') {
            return res.status(400).json({ msg: "Cannot delete a completed delivery order" });
        }
        
        // Prevent deletion of fully paid orders
        if (order.balanceAmount === 0) {
            return res.status(400).json({ msg: "Cannot delete a fully paid order" });
        }
        
        const customer = await Customer.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!customer) return res.status(404).json({ msg: "Customer not found" });
        
        // Delete order transactions and reverse their effects
        const orderTransactions = await Transaction.find({ orderId: req.params.orderId, companyId: req.companyId });
        for (const trans of orderTransactions) {
            // Reverse the transaction effect on balance
            if (trans.type === 'pay') {
                customer.balance += trans.amount;
            } else if (trans.type === 'receive') {
                customer.balance -= trans.amount;
            }
        }
        await Transaction.deleteMany({ orderId: req.params.orderId, companyId: req.companyId });
        await customer.save();
        
        // Delete the order
        await Order.findOneAndDelete({ _id: req.params.orderId, companyId: req.companyId });
        
        res.json({ msg: "Order deleted", customer });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

module.exports = router;
