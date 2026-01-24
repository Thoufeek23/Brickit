const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Customer = require('../models/Customer');
const Employee = require('../models/Employee');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const auth = require('../middleware/auth');

// Get all orders
router.get('/', auth, async (req, res) => {
    try {
        const orders = await Order.find({ companyId: req.companyId })
            .populate('customerId', 'name phone address')
            .populate('driver', 'name')
            .populate('assistingWorkers', 'name')
            .sort({ date: 1 });
        res.json(orders);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Get single order
router.get('/:id', auth, async (req, res) => {
    try {
        const order = await Order.findOne({ _id: req.params.id, companyId: req.companyId })
            .populate('customerId', 'name phone address')
            .populate('driver', 'name')
            .populate('assistingWorkers', 'name');
        if (!order) return res.status(404).json({ msg: "Order not found" });
        res.json(order);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Schedule order
router.put('/:id/schedule', auth, async (req, res) => {
    try {
        const { driver, assistingWorkers, scheduledDate, scheduledTime, username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get order
        const order = await Order.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!order) return res.status(404).json({ msg: "Order not found" });
        
        // Check if any workers are already scheduled on this date
        const scheduledDateOnly = new Date(scheduledDate).toISOString().split('T')[0];
        
        // Find all orders scheduled on the same date that are not closed
        const ordersOnSameDay = await Order.find({
            _id: { $ne: req.params.id }, // Exclude current order
            companyId: req.companyId,
            scheduledDate: {
                $gte: new Date(scheduledDateOnly),
                $lt: new Date(new Date(scheduledDateOnly).getTime() + 24 * 60 * 60 * 1000)
            },
            status: { $nin: ['closed', 'pending'] } // Only check scheduled orders that aren't closed
        }).populate('driver', 'name').populate('assistingWorkers', 'name');
        
        // Collect all busy worker IDs
        const busyWorkerIds = new Set();
        const busyWorkerNames = [];
        
        ordersOnSameDay.forEach(existingOrder => {
            if (existingOrder.driver) {
                busyWorkerIds.add(existingOrder.driver._id.toString());
                busyWorkerNames.push(existingOrder.driver.name);
            }
            existingOrder.assistingWorkers.forEach(worker => {
                busyWorkerIds.add(worker._id.toString());
                busyWorkerNames.push(worker.name);
            });
        });
        
        // Check if selected driver is busy
        if (driver && busyWorkerIds.has(driver)) {
            const driverData = await Employee.findById(driver);
            return res.status(400).json({ 
                msg: `${driverData.name} is already scheduled for another order on ${new Date(scheduledDate).toLocaleDateString()}`
            });
        }
        
        // Check if any assisting workers are busy
        if (assistingWorkers && assistingWorkers.length > 0) {
            const busyAssistingWorkers = [];
            for (const workerId of assistingWorkers) {
                if (busyWorkerIds.has(workerId)) {
                    const workerData = await Employee.findById(workerId);
                    busyAssistingWorkers.push(workerData.name);
                }
            }
            
            if (busyAssistingWorkers.length > 0) {
                return res.status(400).json({ 
                    msg: `The following workers are already scheduled on ${new Date(scheduledDate).toLocaleDateString()}: ${busyAssistingWorkers.join(', ')}`
                });
            }
        }
        
        // Update order
        order.driver = driver || null;
        order.assistingWorkers = assistingWorkers || [];
        order.scheduledDate = scheduledDate;
        order.scheduledTime = scheduledTime;
        order.status = 'scheduled';
        
        await order.save();
        
        // Populate before sending response
        await order.populate('customerId', 'name phone address');
        await order.populate('driver', 'name');
        await order.populate('assistingWorkers', 'name');
        
        res.json(order);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Close order
router.put('/:id/close', auth, async (req, res) => {
    try {
        const { travelExpenses, paymentReceived, paymentComment, username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get order
        const order = await Order.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!order) return res.status(404).json({ msg: "Order not found" });
        
        // Update order
        order.travelExpenses = parseFloat(travelExpenses) || 0;
        order.paymentReceived = parseFloat(paymentReceived) || 0;
        order.paymentComment = paymentComment || '';
        order.closedAt = new Date();
        
        // Update order balance if payment was received
        if (paymentReceived && paymentReceived > 0) {
            order.balanceAmount -= parseFloat(paymentReceived);
            order.advancePaid += parseFloat(paymentReceived);
        }
        
        // Once an order is closed (delivery complete), it stays closed regardless of payment
        order.status = 'closed';
        
        await order.save();
        
        // If payment was received, update customer balance
        if (paymentReceived && paymentReceived > 0) {
            const customer = await Customer.findById(order.customerId);
            if (customer) {
                const balanceBefore = customer.balance;
                customer.balance -= parseFloat(paymentReceived);
                await customer.save();
                
                // Create transaction
                const transaction = new Transaction({
                    customerId: customer._id,
                    orderId: order._id,
                    type: 'pay',
                    amount: parseFloat(paymentReceived),
                    balanceBefore,
                    balanceAfter: customer.balance,
                    description: `Payment for order (${order.numberOfBricks} bricks) - ${paymentComment || 'Order closed'}`,
                    companyId: req.companyId,
                    createdBy: user._id
                });
                await transaction.save();
            }
        }
        
        // Populate before sending response
        await order.populate('customerId', 'name phone address');
        await order.populate('driver', 'name');
        await order.populate('assistingWorkers', 'name');
        
        res.json(order);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

module.exports = router;
