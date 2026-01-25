const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Employee = require('../models/Employee');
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

// Get all employees
router.get('/', auth, async (req, res) => {
    try {
        const employees = await Employee.find({ companyId: req.companyId }).sort({ createdAt: -1 });
        res.json(employees);
    } catch (err) {

        res.status(500).json({ msg: "Server Error" });
    }
});

// Get single employee
router.get('/:id', auth, async (req, res) => {
    try {
        const employee = await Employee.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!employee) return res.status(404).json({ msg: "Employee not found" });
        res.json(employee);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Create employee
router.post('/', auth, upload.array('supportingDocuments', 10), async (req, res) => {
    try {
        const { name, address, phone, type, customType, dateOfJoining, baseSalary } = req.body;
        
        const supportingDocuments = req.files ? req.files.map(file => ({
            filename: file.filename,
            originalName: file.originalname,
            path: file.path
        })) : [];

        const employee = new Employee({
            name,
            address,
            phone,
            type,
            customType: type === 'Custom' ? customType : undefined,
            supportingDocuments,
            dateOfJoining,
            baseSalary,
            balance: 0,
            companyId: req.companyId,
            createdBy: req.userId
        });

        await employee.save();
        res.json(employee);
    } catch (err) {
        console.error(err);
        
        // Handle validation errors
        if (err.name === 'ValidationError') {
            const messages = Object.values(err.errors).map(e => e.message);
            return res.status(400).json({ msg: messages.join(', ') });
        }
        
        // Handle duplicate name error
        if (err.code === 11000) {
            return res.status(400).json({ msg: 'An employee with this name already exists in your company' });
        }
        
        res.status(500).json({ msg: "Server Error" });
    }
});

// Update employee
router.put('/:id', auth, upload.array('supportingDocuments', 10), async (req, res) => {
    try {
        const { name, address, phone, type, customType, dateOfJoining, baseSalary } = req.body;
        
        const updateData = {
            name,
            address,
            phone,
            type,
            customType: type === 'Custom' ? customType : undefined,
            dateOfJoining,
            baseSalary
        };

        // If new files are uploaded, add them to the existing documents
        if (req.files && req.files.length > 0) {
            const employee = await Employee.findOne({ _id: req.params.id, companyId: req.companyId });
            const newDocuments = req.files.map(file => ({
                filename: file.filename,
                originalName: file.originalname,
                path: file.path
            }));
            updateData.supportingDocuments = [...(employee.supportingDocuments || []), ...newDocuments];
        }
        
        const employee = await Employee.findOneAndUpdate(
            { _id: req.params.id, companyId: req.companyId },
            updateData,
            { new: true, runValidators: true }
        );

        if (!employee) return res.status(404).json({ msg: "Employee not found" });
        res.json(employee);
    } catch (err) {
        console.error(err);
        
        // Handle validation errors
        if (err.name === 'ValidationError') {
            const messages = Object.values(err.errors).map(e => e.message);
            return res.status(400).json({ msg: messages.join(', ') });
        }
        
        // Handle duplicate name error
        if (err.code === 11000) {
            return res.status(400).json({ msg: 'An employee with this name already exists in your company' });
        }
        
        res.status(500).json({ msg: "Server Error" });
    }
});

// Delete employee
router.delete('/:id', auth, async (req, res) => {
    try {
        const employee = await Employee.findOneAndDelete({ _id: req.params.id, companyId: req.companyId });
        if (!employee) return res.status(404).json({ msg: "Employee not found" });
        
        // Delete all transactions for this employee
        await Transaction.deleteMany({ employeeId: req.params.id, companyId: req.companyId });
        
        res.json({ msg: "Employee deleted" });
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

// Pay employee
router.post('/:id/pay', auth, async (req, res) => {
    try {
        const { amount, username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get employee and update balance
        const employee = await Employee.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!employee) return res.status(404).json({ msg: "Employee not found" });
        
        const balanceBefore = employee.balance;
        employee.balance -= amount;
        await employee.save();
        
        // Create transaction
        const transaction = new Transaction({
            employeeId: employee._id,
            type: 'pay',
            amount,
            balanceBefore,
            balanceAfter: employee.balance,
            description: `Payment made by ${user.name}`,
            companyId: req.companyId,
            createdBy: user._id
        });
        await transaction.save();
        
        res.json({ employee, transaction });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Receive from employee
router.post('/:id/receive', auth, async (req, res) => {
    try {
        const { amount, username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get employee and update balance
        const employee = await Employee.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!employee) return res.status(404).json({ msg: "Employee not found" });
        
        const balanceBefore = employee.balance;
        employee.balance += amount;
        await employee.save();
        
        // Create transaction
        const transaction = new Transaction({
            employeeId: employee._id,
            type: 'receive',
            amount,
            balanceBefore,
            balanceAfter: employee.balance,
            description: `Payment received by ${user.name}`,
            companyId: req.companyId,
            createdBy: user._id
        });
        await transaction.save();
        
        res.json({ employee, transaction });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Get employee transactions
router.get('/:id/transactions', auth, async (req, res) => {
    try {
        const transactions = await Transaction.find({ employeeId: req.params.id, companyId: req.companyId })
            .sort({ createdAt: -1 })
            .populate('createdBy', 'name username');
        res.json(transactions);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

module.exports = router;
