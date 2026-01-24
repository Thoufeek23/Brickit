import React, { useState } from 'react';
import axios from 'axios';
import API_URL from '../../config';
import './VehicleDetail.css';

const VehicleDetail = ({ vehicle, onBack }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({
        registrationNumber: vehicle.registrationNumber || '',
        fcDue: vehicle.fcDue ? new Date(vehicle.fcDue).toISOString().split('T')[0] : ''
    });
    const [newDocuments, setNewDocuments] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleInputChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleFileChange = (e) => {
        setNewDocuments(Array.from(e.target.files));
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        
        try {
            const data = new FormData();
            Object.keys(formData).forEach(key => {
                data.append(key, formData[key]);
            });
            
            newDocuments.forEach(file => {
                data.append('documents', file);
            });

            await axios.put(`${API_URL}/api/vehicles/${vehicle._id}`, data, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            
            setIsEditing(false);
            setNewDocuments([]);
            onBack();
        } catch (err) {
            console.error('Error updating vehicle:', err);
            const errorMsg = err.response?.data?.msg || err.message || 'Failed to update vehicle';
            setError(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (window.confirm('Are you sure you want to delete this vehicle? This action cannot be undone.')) {
            try {
                await axios.delete(`${API_URL}/api/vehicles/${vehicle._id}`);
                onBack();
            } catch (err) {
                console.error('Error deleting vehicle:', err);
                alert('Failed to delete vehicle');
            }
        }
    };

    const handleDeleteDocument = async (docId) => {
        if (window.confirm('Are you sure you want to delete this document?')) {
            try {
                await axios.delete(`${API_URL}/api/vehicles/${vehicle._id}/documents/${docId}`);
                onBack();
            } catch (err) {
                console.error('Error deleting document:', err);
                alert('Failed to delete document');
            }
        }
    };

    return (
        <div className="vehicle-detail-container">
            <div className="detail-header">
                <button className="back-btn" onClick={onBack}>
                    ← Back to Vehicles
                </button>
                <div className="detail-actions">
                    {!isEditing ? (
                        <>
                            <button className="edit-btn" onClick={() => setIsEditing(true)}>
                                ✏️ Edit
                            </button>
                            <button className="delete-btn" onClick={handleDelete}>
                                🗑️ Delete
                            </button>
                        </>
                    ) : (
                        <button className="cancel-btn" onClick={() => {
                            setIsEditing(false);
                            setError('');
                            setNewDocuments([]);
                        }}>
                            Cancel
                        </button>
                    )}
                </div>
            </div>

            {error && <div className="error-message">{error}</div>}

            {!isEditing ? (
                <div className="detail-content">
                    <div className="detail-section">
                        <h2>🚗 {vehicle.registrationNumber}</h2>
                    </div>

                    <div className="detail-grid">
                        <div className="detail-item">
                            <label>Registration Number</label>
                            <p>{vehicle.registrationNumber}</p>
                        </div>
                        {vehicle.fcDue && (
                            <div className="detail-item">
                                <label>FC Due Date</label>
                                <p>{new Date(vehicle.fcDue).toLocaleDateString()}</p>
                            </div>
                        )}
                    </div>

                    {vehicle.supportingDocuments && vehicle.supportingDocuments.length > 0 && (
                        <div className="documents-section">
                            <h3>📄 Supporting Documents ({vehicle.supportingDocuments.length})</h3>
                            <div className="documents-list">
                                {vehicle.supportingDocuments.map((doc) => (
                                    <div key={doc._id} className="document-item">
                                        <div className="document-info">
                                            <span className="document-icon">
                                                {doc.originalName.endsWith('.pdf') ? '📄' : '🖼️'}
                                            </span>
                                            <div>
                                                <p className="document-name">{doc.originalName}</p>
                                                <small className="document-date">
                                                    Uploaded: {new Date(doc.uploadedAt).toLocaleDateString()}
                                                </small>
                                            </div>
                                        </div>
                                        <button 
                                            className="delete-doc-btn"
                                            onClick={() => handleDeleteDocument(doc._id)}
                                        >
                                            🗑️
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <form onSubmit={handleUpdate} className="edit-form">
                    <div className="form-group">
                        <label>Registration Number*</label>
                        <input
                            type="text"
                            name="registrationNumber"
                            value={formData.registrationNumber}
                            onChange={handleInputChange}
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
                        <label>Add More Documents</label>
                        <input
                            type="file"
                            onChange={handleFileChange}
                            multiple
                            accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
                        />
                        <small>Select additional documents to upload</small>
                        {newDocuments.length > 0 && (
                            <div className="file-list">
                                {newDocuments.map((file, index) => (
                                    <div key={index} className="file-item">
                                        📄 {file.name}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="form-actions">
                        <button type="submit" disabled={loading}>
                            {loading ? 'Updating...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
};

export default VehicleDetail;
