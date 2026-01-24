const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Vehicle = require('../models/Vehicle');
const auth = require('../middleware/auth');

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = 'uploads/vehicles';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({ 
    storage: storage,
    fileFilter: function (req, file, cb) {
        const allowedTypes = /jpeg|jpg|png|pdf|doc|docx/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        
        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb('Error: Only images and documents are allowed!');
        }
    }
});

// Get all vehicles
router.get('/', auth, async (req, res) => {
    try {
        const vehicles = await Vehicle.find({ companyId: req.companyId }).sort({ createdAt: -1 });
        res.json(vehicles);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Get single vehicle
router.get('/:id', auth, async (req, res) => {
    try {
        const vehicle = await Vehicle.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!vehicle) return res.status(404).json({ msg: "Vehicle not found" });
        res.json(vehicle);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Create vehicle with multiple documents
router.post('/', auth, upload.array('documents', 10), async (req, res) => {
    try {
        const { registrationNumber, fcDue } = req.body;
        
        // Check if vehicle with this registration number already exists
        const existingVehicle = await Vehicle.findOne({ 
            registrationNumber: registrationNumber.toUpperCase(),
            companyId: req.companyId
        });
        if (existingVehicle) {
            return res.status(400).json({ msg: "Vehicle with this registration number already exists" });
        }

        // Process uploaded documents
        const supportingDocuments = req.files ? req.files.map(file => ({
            filename: file.filename,
            originalName: file.originalname,
            path: file.path
        })) : [];

        const newVehicle = new Vehicle({
            registrationNumber,
            fcDue: fcDue || undefined,
            supportingDocuments,
            companyId: req.companyId
        });

        const vehicle = await newVehicle.save();
        res.json(vehicle);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Update vehicle
router.put('/:id', auth, upload.array('documents', 10), async (req, res) => {
    try {
        const { registrationNumber, fcDue } = req.body;
        
        let vehicle = await Vehicle.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!vehicle) return res.status(404).json({ msg: "Vehicle not found" });

        // Check if registration number is being changed and if new one already exists
        if (registrationNumber && registrationNumber.toUpperCase() !== vehicle.registrationNumber) {
            const existingVehicle = await Vehicle.findOne({ 
                registrationNumber: registrationNumber.toUpperCase(),
                companyId: req.companyId,
                _id: { $ne: req.params.id }
            });
            if (existingVehicle) {
                return res.status(400).json({ msg: "Vehicle with this registration number already exists" });
            }
        }

        // Process new uploaded documents if any
        if (req.files && req.files.length > 0) {
            const newDocuments = req.files.map(file => ({
                filename: file.filename,
                originalName: file.originalname,
                path: file.path
            }));
            vehicle.supportingDocuments = [...vehicle.supportingDocuments, ...newDocuments];
        }

        // Update other fields
        if (registrationNumber) vehicle.registrationNumber = registrationNumber;
        if (fcDue !== undefined) vehicle.fcDue = fcDue || undefined;

        vehicle = await vehicle.save();
        res.json(vehicle);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Delete a supporting document
router.delete('/:id/documents/:docId', auth, async (req, res) => {
    try {
        const vehicle = await Vehicle.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!vehicle) return res.status(404).json({ msg: "Vehicle not found" });

        const document = vehicle.supportingDocuments.id(req.params.docId);
        if (!document) return res.status(404).json({ msg: "Document not found" });

        // Delete file from filesystem
        if (fs.existsSync(document.path)) {
            fs.unlinkSync(document.path);
        }

        // Remove document from array
        vehicle.supportingDocuments.pull(req.params.docId);
        await vehicle.save();

        res.json({ msg: "Document deleted successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

// Delete vehicle
router.delete('/:id', auth, async (req, res) => {
    try {
        const vehicle = await Vehicle.findOne({ _id: req.params.id, companyId: req.companyId });
        if (!vehicle) return res.status(404).json({ msg: "Vehicle not found" });

        // Delete all associated documents
        vehicle.supportingDocuments.forEach(doc => {
            if (fs.existsSync(doc.path)) {
                fs.unlinkSync(doc.path);
            }
        });

        await Vehicle.findOneAndDelete({ _id: req.params.id, companyId: req.companyId });
        res.json({ msg: "Vehicle deleted" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
});

module.exports = router;
