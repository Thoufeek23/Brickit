import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API_URL from '../../config';
import './Employees.css';
import EmployeeDetail from './EmployeeDetail';

const Employees = ({ user }) => {
    const [employees, setEmployees] = useState([]);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);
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

    useEffect(() => {
        fetchEmployees();
    }, []);

    const fetchEmployees = async () => {
        try {
            const res = await axios.get(`${API_URL}/api/employees`);
            setEmployees(res.data);
        } catch (err) {
            console.error('Error fetching employees:', err);
            setError('Failed to load employees');
        }
    };

    const handleAddEmployee = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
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

            const response = await axios.post(`${API_URL}/api/employees`, formDataToSend, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            
            console.log('Employee added successfully:', response.data);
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

    if (selectedEmployee) {
        return (
            <EmployeeDetail 
                employee={selectedEmployee} 
                onBack={() => {
                    setSelectedEmployee(null);
                    fetchEmployees();
                }}
                user={user}
            />
        );
    }

    return (
        <div className="employees-container">
            <div className="employees-header">
                <h2>Employees</h2>
                <button className="add-btn" onClick={() => setShowAddModal(true)}>
                    + Add Employee
                </button>
            </div>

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
                <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Add New Employee</h3>
                            <button className="close-btn" onClick={() => setShowAddModal(false)}>×</button>
                        </div>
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
