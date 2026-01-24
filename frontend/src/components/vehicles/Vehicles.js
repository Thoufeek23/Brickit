import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API_URL from '../../config';
import './Vehicles.css';
import VehicleDetail from './VehicleDetail';

const Vehicles = ({ user }) => {
    const [vehicles, setVehicles] = useState([]);
    const [selectedVehicle, setSelectedVehicle] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [formData, setFormData] = useState({
        registrationNumber: '',
        fcDue: ''
    });
    const [documents, setDocuments] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchVehicles();
    }, []);

    const fetchVehicles = async () => {
        try {
            const res = await axios.get(`${API_URL}/api/vehicles`);
            setVehicles(res.data);
        } catch (err) {
            console.error('Error fetching vehicles:', err);
            setError('Failed to load vehicles');
        }
    };

    const handleInputChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleFileChange = (e) => {
        setDocuments(Array.from(e.target.files));
    };

    const handleAddVehicle = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        
        try {
            const data = new FormData();
            Object.keys(formData).forEach(key => {
                data.append(key, formData[key]);
            });
            
            documents.forEach(file => {
                data.append('documents', file);
            });

            await axios.post(`${API_URL}/api/vehicles`, data, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            
            setShowAddModal(false);
            setFormData({
                registrationNumber: '',
                fcDue: ''
            });
            setDocuments([]);
            fetchVehicles();
        } catch (err) {
            console.error('Error adding vehicle:', err);
            const errorMsg = err.response?.data?.msg || err.message || 'Failed to add vehicle';
            setError(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    if (selectedVehicle) {
        return (
            <VehicleDetail 
                vehicle={selectedVehicle} 
                onBack={() => {
                    setSelectedVehicle(null);
                    fetchVehicles();
                }}
                user={user}
            />
        );
    }

    return (
        <div className="vehicles-container">
            <div className="vehicles-header">
                <h2>Vehicles</h2>
                <button className="add-btn" onClick={() => setShowAddModal(true)}>
                    + Add Vehicle
                </button>
            </div>

            <div className="vehicles-grid">
                {vehicles.map((vehicle) => (
                    <div 
                        key={vehicle._id} 
                        className="vehicle-card"
                        onClick={() => setSelectedVehicle(vehicle)}
                    >
                        <div className="vehicle-icon">🚗</div>
                        <h3>{vehicle.registrationNumber}</h3>
                        {vehicle.fcDue && (
                            <p className="fc-due">FC Due: {new Date(vehicle.fcDue).toLocaleDateString()}</p>
                        )}
                        {vehicle.supportingDocuments && vehicle.supportingDocuments.length > 0 && (
                            <div className="documents-count">
                                📄 {vehicle.supportingDocuments.length} document{vehicle.supportingDocuments.length !== 1 ? 's' : ''}
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {showAddModal && (
                <div className="modal-overlay">
                    <div className="modal">
                        <h3>Add New Vehicle</h3>
                        {error && <div className="error-message">{error}</div>}
                        <form onSubmit={handleAddVehicle}>
                            <div className="form-group">
                                <label>Registration Number*</label>
                                <input
                                    type="text"
                                    name="registrationNumber"
                                    value={formData.registrationNumber}
                                    onChange={handleInputChange}
                                    placeholder="e.g., ABC-1234"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>FC Due Date</label>
                                <input
                                    type="date"
                                    name="fcDue"
                                    value={formData.fcDue}
                                    onChange={handleInputChange}
                                />
                            </div>
                            <div className="form-group">
                                <label>Supporting Documents*</label>
                                <input
                                    type="file"
                                    onChange={handleFileChange}
                                    multiple
                                    accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
                                    required
                                />
                                <small>You can select multiple files (Images and PDFs)</small>
                                {documents.length > 0 && (
                                    <div className="file-list">
                                        {documents.map((file, index) => (
                                            <div key={index} className="file-item">
                                                📄 {file.name}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <div className="modal-actions">
                                <button 
                                    type="button" 
                                    onClick={() => {
                                        setShowAddModal(false);
                                        setError('');
                                        setDocuments([]);
                                    }}
                                    disabled={loading}
                                >
                                    Cancel
                                </button>
                                <button type="submit" disabled={loading}>
                                    {loading ? 'Adding...' : 'Add Vehicle'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Vehicles;
