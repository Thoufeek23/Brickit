import React, { useState, useEffect, useCallback } from 'react';
import api from '../../api';
import './Employees.css';
import EmployeeDetail from './EmployeeDetail';

const Employees = ({ user, showOnlyMyProfile = false }) => {
    const [employees, setEmployees] = useState([]);
    const [pendingUsers] = useState([]);
    const [, setPendingRequests] = useState([]);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [selectedPendingUser, setSelectedPendingUser] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        address: '',
        phone: '',
        type: '',
        customType: '',
        dateOfJoining: '',
        baseSalary: ''
    });
    const [documents, setDocuments] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const fetchMyProfile = useCallback(async () => {
        try {
            const res = await api.get(`/api/employees/${user.employeeId}`);
            setSelectedEmployee(res.data);
        } catch (err) {
            
            setError('Unable to load your profile');
        }
    }, [user.employeeId]);

    const fetchEmployees = useCallback(async () => {
        try {
            const res = await api.get('/api/employees');
            setEmployees(res.data);
        } catch (err) {
            
            // Don't show error on initial load
        }
    }, []);

    const fetchPendingRequests = useCallback(async () => {
        try {
            const res = await api.get('/api/companies/pending-requests');
            setPendingRequests(res.data);
        } catch (err) {
            
        }
    }, []);

    useEffect(() => {
        if (showOnlyMyProfile && user.employeeId) {
            // Fetch only the current user's employee record
            fetchMyProfile();
        } else {
            fetchEmployees();
            if (user.role === 'company_admin') {
                fetchPendingRequests();
            }
        }
    }, [showOnlyMyProfile, user.employeeId, fetchMyProfile, fetchEmployees, fetchPendingRequests, user.role]);

    const handleAddEmployee = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        
        // Validate phone number is exactly 10 digits
        const phoneDigits = formData.phone.replace(/\D/g, '');
        if (phoneDigits.length !== 10) {
            setError('Phone number must be exactly 10 digits');
            setLoading(false);
            return;
        }
        
        try {
            // Check if this is approving a pending user
            if (selectedPendingUser) {
                const employeeData = {
                    name: formData.name,
                    address: formData.address,
                    phone: formData.phone,
                    type: formData.type,
                    customType: formData.type === 'Custom' ? formData.customType : undefined,
                    dateOfJoining: formData.dateOfJoining,
                    baseSalary: formData.baseSalary
                };

                await api.post('/api/companies/approve-and-create-employee', {
                    userId: selectedPendingUser._id,
                    employeeData
                });

                setSelectedPendingUser(null);
                fetchPendingRequests();
            } else {
                // Regular employee add
                const formDataToSend = new FormData();
                formDataToSend.append('name', formData.name);
                formDataToSend.append('address', formData.address);
                formDataToSend.append('phone', formData.phone);
                formDataToSend.append('type', formData.type);
                if (formData.type === 'Custom') {
                    formDataToSend.append('customType', formData.customType);
                }
                formDataToSend.append('dateOfJoining', formData.dateOfJoining);
                formDataToSend.append('baseSalary', formData.baseSalary);
                
                // Append all documents
                documents.forEach((doc) => {
                    formDataToSend.append('documents', doc);
                });

                await api.post('/api/employees', formDataToSend, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
            }
            
            setShowAddModal(false);
            setFormData({ name: '', address: '', phone: '', type: '', customType: '', dateOfJoining: '', baseSalary: '' });
            setDocuments([]);
            fetchEmployees();
        } catch (err) {
            console.error('Error adding employee:', err);
            const errorMsg = err.response?.data?.msg || err.message || 'Failed to add employee';
            setError(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    const handleApprovePendingUser = (pendingUser) => {
        setSelectedPendingUser(pendingUser);
        setFormData({
            name: pendingUser.name,
            address: '',
            phone: '',
            type: '',
            customType: '',
            dateOfJoining: '',
            baseSalary: ''
        });
        setShowAddModal(true);
    };

    const handleRejectPendingUser = async (userId) => {
        if (!window.confirm('Are you sure you want to reject this user?')) {
            return;
        }

        setLoading(true);
        try {
            await api.post('/api/companies/approve-user', { userId, action: 'reject' });
            fetchPendingRequests();
        } catch (err) {

            alert(err.response?.data?.msg || 'Failed to reject user');
        } finally {
            setLoading(false);
        }
    };

    if (selectedEmployee) {
        return (
            <EmployeeDetail 
                employee={selectedEmployee} 
                onBack={() => {
                    setSelectedEmployee(null);
                    if (!showOnlyMyProfile) {
                        fetchEmployees();
                    }
                }}
                user={user}
                readOnly={showOnlyMyProfile}
            />
        );
    }

    // If showing only profile and no employee selected, show empty state
    if (showOnlyMyProfile && !selectedEmployee) {
        return (
            <div className="employees-container">
                <div className="employees-header">
                    <h2>My Profile</h2>
                </div>
                <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
                    <p>Your employee profile is loading...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="employees-container">
            <div className="employees-header">
                <h2>Employees</h2>
                {!showOnlyMyProfile && (
                    <button className="add-btn" onClick={() => {
                        setSelectedPendingUser(null);
                        setFormData({ name: '', address: '', phone: '', type: '', customType: '', dateOfJoining: '', baseSalary: '' });
                        setShowAddModal(true);
                    }}>
                        + Add Employee
                    </button>
                )}
            </div>

            {!showOnlyMyProfile && user.role === 'company_admin' && pendingUsers.length > 0 && (
                <div className="pending-requests-section">
                    <h3>Pending Join Requests ({pendingUsers.length})</h3>
                    <div className="pending-users-list">
                        {pendingUsers.map((pendingUser) => (
                            <div key={pendingUser._id} className="pending-user-card">
                                <div className="pending-user-info">
                                    <div className="pending-user-avatar">
                                        {pendingUser.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div className="pending-user-details">
                                        <h4>{pendingUser.name}</h4>
                                        <p className="pending-username">@{pendingUser.username}</p>
                                        <p className="pending-date">
                                            Requested: {new Date(pendingUser.createdAt).toLocaleDateString()}
                                        </p>
                                    </div>
                                </div>
                                <div className="pending-user-actions">
                                    <button
                                        className="approve-btn-small"
                                        onClick={() => handleApprovePendingUser(pendingUser)}
                                        disabled={loading}
                                    >
                                        ✓ Approve & Add Details
                                    </button>
                                    <button
                                        className="reject-btn-small"
                                        onClick={() => handleRejectPendingUser(pendingUser._id)}
                                        disabled={loading}
                                    >
                                        ✗ Reject
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="employees-grid">
                {employees.map((employee) => (
                    <div 
                        key={employee._id} 
                        className={`employee-card ${employee.balance > 0 ? 'positive' : 'negative'}`}
                        onClick={() => setSelectedEmployee(employee)}
                    >
                        <div className="employee-avatar">
                            {employee.name.charAt(0).toUpperCase()}
                        </div>
                        <h3>{employee.name}</h3>
                        <p className="employee-position">{employee.type === 'Custom' ? employee.customType : employee.type}</p>
                        <div className="employee-balance">
                            <span className="balance-label">Balance</span>
                            <span className="balance-amount">₹{employee.balance.toFixed(2)}</span>
                        </div>
                    </div>
                ))}
            </div>

            {showAddModal && (
                <div className="modal-overlay" onClick={() => {
                    setShowAddModal(false);
                    setSelectedPendingUser(null);
                }}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{selectedPendingUser ? `Approve ${selectedPendingUser.name} & Add Employee Details` : 'Add New Employee'}</h3>
                            <button className="close-btn" onClick={() => {
                                setShowAddModal(false);
                                setSelectedPendingUser(null);
                            }}>×</button>
                        </div>
                        {selectedPendingUser && (
                            <div className="approval-notice">
                                <p>✓ This will approve <strong>@{selectedPendingUser.username}</strong> and create their employee record.</p>
                            </div>
                        )}
                        <form onSubmit={handleAddEmployee}>
                            <div className="form-group">
                                <label>Name *</label>
                                <input 
                                    type="text" 
                                    value={formData.name}
                                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                                    placeholder="Enter full name"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Address *</label>
                                <textarea 
                                    value={formData.address}
                                    onChange={(e) => setFormData({...formData, address: e.target.value})}
                                    placeholder="Enter complete address"
                                    rows="3"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Phone Number *</label>
                                <input 
                                    type="tel" 
                                    value={formData.phone}
                                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                    placeholder="Enter phone number"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Type *</label>
                                <select 
                                    value={formData.type}
                                    onChange={(e) => setFormData({...formData, type: e.target.value})}
                                    required
                                >
                                    <option value="">Select type</option>
                                    <option value="Manager">Manager</option>
                                    <option value="Loadman">Loadman</option>
                                    <option value="Sithal">Sithal</option>
                                    <option value="Adukkal">Adukkal</option>
                                    <option value="Machine Worker">Machine Worker</option>
                                    <option value="Custom">Custom</option>
                                </select>
                            </div>
                            {formData.type === 'Custom' && (
                                <div className="form-group">
                                    <label>Custom Type *</label>
                                    <input 
                                        type="text" 
                                        value={formData.customType}
                                        onChange={(e) => setFormData({...formData, customType: e.target.value})}
                                        placeholder="Enter custom type"
                                        required
                                    />
                                </div>
                            )}
                            <div className="form-group">
                                <label>Date of Joining *</label>
                                <input 
                                    type="date" 
                                    value={formData.dateOfJoining}
                                    onChange={(e) => setFormData({...formData, dateOfJoining: e.target.value})}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Base Salary *</label>
                                <input 
                                    type="number" 
                                    value={formData.baseSalary}
                                    onChange={(e) => setFormData({...formData, baseSalary: e.target.value})}
                                    placeholder="Enter base salary"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Supporting Documents</label>
                                <input 
                                    type="file" 
                                    multiple
                                    onChange={(e) => setDocuments(Array.from(e.target.files))}
                                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                                />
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
                            {error && <div className="error-message">{error}</div>}
                            <button type="submit" className="submit-btn" disabled={loading}>
                                {loading ? 'Adding...' : 'Add Employee'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Employees;
