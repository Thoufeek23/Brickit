const express = require('express');
const router = express.Router();
const Company = require('../models/Company');
const User = require('../models/User');
const Employee = require('../models/Employee');
const auth = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

// Get all companies (for users to select from)
router.get('/', auth, async (req, res) => {
    try {
        const companies = await Company.find({ isActive: true })
            .populate('adminUserId', 'name username')
            .select('name companyId createdAt')
            .sort({ name: 1 });
        res.json(companies);
    } catch (err) {
        console.error('Companies fetch error:', err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Create a new company (super admin only - Thoufeek23)
router.post('/', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        
        if (user.role !== 'super_admin') {
            return res.status(403).json({ msg: "Only super admin can create companies" });
        }

        const { name, adminUsername, adminPassword, adminPin, adminName } = req.body;

        // Check if company name already exists
        const existingCompany = await Company.findOne({ name });
        if (existingCompany) {
            return res.status(400).json({ msg: "Company with this name already exists" });
        }

        // Check if username already exists
        const existingUser = await User.findOne({ username: adminUsername });
        if (existingUser) {
            return res.status(400).json({ msg: "Username already taken" });
        }

        // Generate unique company ID
        const companyId = uuidv4();

        // Hash the password and secret pin
        const bcrypt = require('bcryptjs');
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(adminPassword, salt);
        const hashedPin = await bcrypt.hash(adminPin, salt);

        // Create the admin user with temporary credentials
        const adminUser = new User({
            name: adminName,
            username: adminUsername,
            password: hashedPassword,
            secretPin: hashedPin,
            companyId,
            role: 'company_admin',
            approvalStatus: 'approved',
            approvedBy: user._id,
            approvedAt: new Date(),
            isFirstLogin: true,
            createdBySuperAdmin: true
        });

        await adminUser.save();

        // Create company
        const company = new Company({
            name,
            companyId,
            adminUserId: adminUser._id,
            createdBy: user.username
        });

        await company.save();

        res.json(company);
    } catch (err) {

        res.status(500).json({ msg: "Server Error" });
    }
});

// Request to join a company
router.post('/request-join', auth, async (req, res) => {
    try {
        const { companyId } = req.body;
        
        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({ msg: "User not found" });
        }

        // Check if company exists
        const company = await Company.findOne({ companyId });
        if (!company) {
            return res.status(404).json({ msg: "Company not found" });
        }

        // Update user's request
        user.requestedCompanyId = companyId;
        user.approvalStatus = 'pending';
        await user.save();

        res.json({ msg: "Join request submitted successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Get pending requests for a company (admin only)
router.get('/pending-requests', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        
        if (user.role !== 'company_admin' && user.role !== 'super_admin') {
            return res.status(403).json({ msg: "Access denied" });
        }

        const pendingUsers = await User.find({
            requestedCompanyId: user.companyId,
            approvalStatus: 'pending'
        }).select('name username createdAt');

        res.json(pendingUsers);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Approve/Reject user request (admin only)
router.post('/approve-user', auth, async (req, res) => {
    try {
        const { userId, action } = req.body; // action: 'approve' or 'reject'
        
        const admin = await User.findById(req.userId);
        if (admin.role !== 'company_admin' && admin.role !== 'super_admin') {
            return res.status(403).json({ msg: "Only company admin can approve users" });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ msg: "User not found" });
        }

        if (user.requestedCompanyId !== admin.companyId) {
            return res.status(403).json({ msg: "User not requesting to join your company" });
        }

        if (action === 'approve') {
            user.companyId = user.requestedCompanyId;
            user.approvalStatus = 'approved';
            user.role = 'user';
            user.approvedBy = admin._id;
            user.approvedAt = new Date();
        } else if (action === 'reject') {
            user.approvalStatus = 'rejected';
        }

        await user.save();

        res.json({ msg: `User ${action}d successfully`, user });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Get company employees (for Thoufeek23 to manage)
router.get('/:companyId/employees', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        
        if (user.role !== 'super_admin') {
            return res.status(403).json({ msg: "Access denied" });
        }

        const employees = await User.find({
            companyId: req.params.companyId,
            role: { $in: ['user', 'company_admin'] }
        }).select('name username role approvalStatus createdAt');

        res.json(employees);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Make user company admin (Thoufeek23 only)
router.post('/make-admin', auth, async (req, res) => {
    try {
        const superAdmin = await User.findById(req.userId);
        
        if (superAdmin.role !== 'super_admin') {
            return res.status(403).json({ msg: "Only super admin can assign company admins" });
        }

        const { userId, companyId } = req.body;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ msg: "User not found" });
        }

        // Update user role
        user.role = 'company_admin';
        user.companyId = companyId;
        user.approvalStatus = 'approved';
        await user.save();

        // Update company admin
        await Company.findOneAndUpdate(
            { companyId },
            { adminUserId: user._id }
        );

        res.json({ msg: "User promoted to company admin", user });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Get all companies with details (super admin only)
router.get('/all-details', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        
        if (user.role !== 'super_admin') {
            return res.status(403).json({ msg: "Access denied" });
        }

        const companies = await Company.find()
            .populate('adminUserId', 'name username')
            .sort({ createdAt: -1 });

        res.json(companies);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Update company (super admin only)
router.put('/:id', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        
        if (user.role !== 'super_admin') {
            return res.status(403).json({ msg: "Only super admin can update companies" });
        }

        const { name, adminUsername } = req.body;

        // Validate ObjectId
        if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({ msg: "Invalid company ID format" });
        }

        // Find the company
        const company = await Company.findById(req.params.id);
        if (!company) {

            return res.status(404).json({ msg: "Company not found" });
        }

        // Check if name is being changed and if it already exists
        if (name && name !== company.name) {
            const existingCompany = await Company.findOne({ name, _id: { $ne: req.params.id } });
            if (existingCompany) {
                return res.status(400).json({ msg: "Company with this name already exists" });
            }
            company.name = name;
        }

        // Update admin if provided
        if (adminUsername) {
            const adminUser = await User.findOne({ username: adminUsername });
            if (!adminUser) {
                return res.status(404).json({ msg: "Admin user not found" });
            }

            // Remove old admin role if different user
            if (company.adminUserId && company.adminUserId.toString() !== adminUser._id.toString()) {
                const oldAdmin = await User.findById(company.adminUserId);
                if (oldAdmin && oldAdmin.companyId === company.companyId) {
                    oldAdmin.role = 'user';
                    await oldAdmin.save();
                }
            }

            // Update new admin
            adminUser.companyId = company.companyId;
            adminUser.role = 'company_admin';
            adminUser.approvalStatus = 'approved';
            adminUser.approvedBy = user._id;
            adminUser.approvedAt = new Date();
            await adminUser.save();

            company.adminUserId = adminUser._id;
        }

        await company.save();

        const updatedCompany = await Company.findById(req.params.id).populate('adminUserId', 'name username');
        res.json(updatedCompany);
    } catch (err) {

        res.status(500).json({ msg: "Server Error" });
    }
});

// Approve user and create employee in one step (company admin only)
router.post('/approve-and-create-employee', auth, async (req, res) => {
    try {
        const adminUser = await User.findById(req.userId);
        
        if (adminUser.role !== 'company_admin') {
            return res.status(403).json({ msg: "Only company admins can approve users" });
        }

        const { userId, employeeData } = req.body;

        // Find the pending user
        const pendingUser = await User.findById(userId);
        if (!pendingUser) {
            return res.status(404).json({ msg: "User not found" });
        }

        if (pendingUser.requestedCompanyId !== adminUser.companyId) {
            return res.status(403).json({ msg: "This user didn't request to join your company" });
        }

        // Validate phone number (min 10 digits)
        if (employeeData.phone) {
            const digitsOnly = employeeData.phone.replace(/\D/g, '');
            if (digitsOnly.length < 10) {
                return res.status(400).json({ msg: "Phone number must be at least 10 digits" });
            }
        }

        // Check for duplicate employee name in this company
        const existingEmployee = await Employee.findOne({ 
            name: employeeData.name,
            companyId: adminUser.companyId
        });
        if (existingEmployee) {
            return res.status(400).json({ msg: "An employee with this name already exists in your company" });
        }

        // Approve the user
        pendingUser.companyId = adminUser.companyId;
        pendingUser.role = 'user';
        pendingUser.approvalStatus = 'approved';
        pendingUser.approvedBy = adminUser._id;
        pendingUser.approvedAt = new Date();
        pendingUser.requestedCompanyId = undefined;
        await pendingUser.save();

        // Create the employee record
        const employee = new Employee({
            ...employeeData,
            companyId: adminUser.companyId,
            userId: pendingUser._id
        });

        await employee.save();

        // Link user to employee
        pendingUser.employeeId = employee._id;
        await pendingUser.save();

        res.json({ 
            msg: "User approved and employee created successfully",
            employee 
        });
    } catch (err) {
        console.error('Error approving user and creating employee:', err);
        if (err.code === 11000) {
            return res.status(400).json({ msg: "An employee with this name already exists in your company" });
        }
        res.status(500).json({ msg: "Server Error" });
    }
});

// Delete company (super admin only)
router.delete('/:id', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        
        if (user.role !== 'super_admin') {
            return res.status(403).json({ msg: "Only super admin can delete companies" });
        }

        // Validate ObjectId
        if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({ msg: "Invalid company ID format" });
        }

        const company = await Company.findById(req.params.id);
        if (!company) {
            console.error(`Company not found with ID: ${req.params.id}`);
            return res.status(404).json({ msg: "Company not found" });
        }

        // Update all users in this company to pending status
        await User.updateMany(
            { companyId: company.companyId },
            { 
                $unset: { companyId: 1 },
                role: 'pending',
                approvalStatus: 'pending'
            }
        );

        // Delete the company
        await Company.findByIdAndDelete(req.params.id);

        res.json({ msg: "Company deleted successfully" });
    } catch (err) {

        res.status(500).json({ msg: "Server Error" });
    }
});

module.exports = router;
