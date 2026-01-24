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

        // Generate unique company ID for this user
        const companyId = uuidv4();

        // Save User
        user = new User({
            name,
            username,
            password: hashedPassword,
            secretPin: hashedPin,
            companyId
        });

        await user.save();

        // Create JWT Token
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

        res.json({ token, user: { name, username, companyId } });

    } catch (err) {
        console.error(err);
        res.status(500).send("Server Error");
    }
});

router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        // Check if user exists
        let user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: "Invalid credentials" });

        // Verify password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ msg: "Invalid credentials" });

        // Create JWT Token
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

        res.json({ token, user: { name: user.name, username: user.username } });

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

module.exports = router;