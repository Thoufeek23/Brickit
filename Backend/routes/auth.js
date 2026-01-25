// Backend/routes/auth.js
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

router.post('/register', async (req, res) => {
    try {
        const { name, username, password, secretPin } = req.body;

        // Check if user already exists
        let user = await User.findOne({ username });
        if (user) return res.status(400).json({ msg: "Username already taken" });

        // Hash the password and secret pin
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const hashedPin = await bcrypt.hash(secretPin, salt);

        // Check if this is Thoufeek23 - make super admin
        const role = username.toLowerCase() === 'thoufeek23' ? 'super_admin' : 'pending';
        const approvalStatus = username.toLowerCase() === 'thoufeek23' ? 'approved' : 'pending';

        // Save User
        user = new User({
            name,
            username,
            password: hashedPassword,
            secretPin: hashedPin,
            role,
            approvalStatus
        });

        await user.save();

        // Create JWT Token
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

        res.json({ 
            token, 
            user: { 
                name, 
                username, 
                role,
                approvalStatus 
            } 
        });

    } catch (err) {
        console.error(err);
        res.status(500).send("Server Error");
    }
});

router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        // Check if user exists
        let user = await User.findOne({ username }).populate('employeeId');
        if (!user) return res.status(400).json({ msg: "Invalid credentials" });

        // Verify password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ msg: "Invalid credentials" });

        // Create JWT Token
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

        // Check if first login is required
        if (user.isFirstLogin && user.createdBySuperAdmin) {
            return res.json({ 
                token, 
                user: { 
                    name: user.name, 
                    username: user.username,
                    role: user.role,
                    approvalStatus: user.approvalStatus,
                    companyId: user.companyId,
                    requestedCompanyId: user.requestedCompanyId,
                    employeeType: user.employeeId?.type,
                    employeeId: user.employeeId?._id
                },
                isFirstLogin: true
            });
        }

        res.json({ 
            token, 
            user: { 
                name: user.name, 
                username: user.username,
                role: user.role,
                approvalStatus: user.approvalStatus,
                companyId: user.companyId,
                requestedCompanyId: user.requestedCompanyId,
                employeeType: user.employeeId?.type,
                employeeId: user.employeeId?._id
            } 
        });

    } catch (err) {
        res.status(500).send("Server Error");
    }
});

router.post('/verify-pin', async (req, res) => {
    try {
        const { username, secretPin } = req.body;

        // Check if user exists
        let user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });

        // Verify secret pin
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });

        res.json({ msg: "Pin verified successfully" });

    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

router.post('/reset-password', async (req, res) => {
    try {
        const { username, secretPin, newPassword } = req.body;

        // Check if user exists
        let user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "User not found" });

        // Verify secret pin
        const isPinMatch = await bcrypt.compare(secretPin, user.secretPin);
        if (!isPinMatch) return res.status(400).json({ msg: "Invalid secret pin" });

        // Hash new password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        // Update password
        user.password = hashedPassword;
        await user.save();

        res.json({ msg: "Password reset successfully" });

    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Change credentials on first login (for users created by super admin)
router.post('/change-credentials', async (req, res) => {
    try {
        const { oldUsername, oldPassword, oldPin, newUsername, newPassword, newPin } = req.body;

        // Find user by old username
        let user = await User.findOne({ username: oldUsername });
        if (!user) return res.status(400).json({ msg: "Invalid credentials" });

        // Verify user was created by super admin and is on first login
        if (!user.isFirstLogin || !user.createdBySuperAdmin) {
            return res.status(403).json({ msg: "This action is not allowed" });
        }

        // Verify old credentials
        const isPasswordMatch = await bcrypt.compare(oldPassword, user.password);
        const isPinMatch = await bcrypt.compare(oldPin, user.secretPin);
        
        if (!isPasswordMatch || !isPinMatch) {
            return res.status(400).json({ msg: "Invalid old credentials" });
        }

        // Check if new username is already taken (and it's not the same user)
        if (newUsername !== oldUsername) {
            const existingUser = await User.findOne({ username: newUsername });
            if (existingUser) {
                return res.status(400).json({ msg: "Username already taken" });
            }
        }

        // Hash new credentials
        const salt = await bcrypt.genSalt(10);
        user.username = newUsername;
        user.password = await bcrypt.hash(newPassword, salt);
        user.secretPin = await bcrypt.hash(newPin, salt);
        user.isFirstLogin = false;

        await user.save();

        // Generate new token
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

        res.json({ 
            msg: "Credentials changed successfully",
            token,
            user: {
                name: user.name,
                username: user.username,
                role: user.role,
                approvalStatus: user.approvalStatus,
                companyId: user.companyId
            }
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

module.exports = router;