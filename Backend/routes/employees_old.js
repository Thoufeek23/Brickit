const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Employee = require('../models/Employee');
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

// Get all employees
router.get('/', async (req, res) => {
    try {
        const employees = await Employee.find().sort({ createdAt: -1 });
        res.json(employees);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Get single employee
router.get('/:id', async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id);
        if (!employee) return res.status(404).json({ msg: "Employee not found" });
        res.json(employee);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Create employee
router.post('/', upload.array('documents', 10), async (req, res) => {
    try {
        console.log('Received employee data:', req.body);
        console.log('Received files:', req.files);
        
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
            dateOfJoining: dateOfJoining || new Date(),
            baseSalary,
            balance: 0
        });

        await employee.save();
        console.log('Employee saved successfully:', employee._id);
        res.json(employee);
    } catch (err) {
        console.error('Error creating employee:', err);
        res.status(500).json({ msg: err.message || "Server Error" });
    }
});

// Update employee
router.put('/:id', upload.array('documents', 10), async (req, res) => {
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
            const employee = await Employee.findById(req.params.id);
            const newDocuments = req.files.map(file => ({
                filename: file.filename,
                originalName: file.originalname,
                path: file.path
            }));
            updateData.supportingDocuments = [...(employee.supportingDocuments || []), ...newDocuments];
        }
        
        const employee = await Employee.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true }
        );

        if (!employee) return res.status(404).json({ msg: "Employee not found" });
        res.json(employee);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Delete employee
router.delete('/:id', async (req, res) => {
    try {
        const employee = await Employee.findByIdAndDelete(req.params.id);
        if (!employee) return res.status(404).json({ msg: "Employee not found" });
        
        // Delete all transactions for this employee
        await Transaction.deleteMany({ employeeId: req.params.id });
        
        res.json({ msg: "Employee deleted" });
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

// Pay employee
router.post('/:id/pay', async (req, res) => {
    try {
        const { amount, username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get employee and update balance
        const employee = await Employee.findById(req.params.id);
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
router.post('/:id/receive', async (req, res) => {
    try {
        const { amount, username, secretPin } = req.body;
        
        // Verify pin
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });
        
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });
        
        // Get employee and update balance
        const employee = await Employee.findById(req.params.id);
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
router.get('/:id/transactions', async (req, res) => {
    try {
        const transactions = await Transaction.find({ employeeId: req.params.id })
            .sort({ createdAt: -1 })
            .populate('createdBy', 'name username');
        res.json(transactions);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

module.exports = router;
