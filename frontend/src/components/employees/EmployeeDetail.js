import React, { useState, useEffect } from 'react';
import api from '../../api';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import './EmployeeDetail.css';

const EmployeeDetail = ({ employee, onBack, user, readOnly = false }) => {
    const [employeeData, setEmployeeData] = useState(employee);
    const [transactions, setTransactions] = useState([]);
    const [showPinModal, setShowPinModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [transactionType, setTransactionType] = useState('');
    const [amount, setAmount] = useState('');
    const [pin, setPin] = useState('');
    const [deletePin, setDeletePin] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [editData, setEditData] = useState({
        name: employee.name,
        address: employee.address,
        phone: employee.phone,
        type: employee.type,
        customType: employee.customType || '',
        dateOfJoining: employee.dateOfJoining ? new Date(employee.dateOfJoining).toISOString().split('T')[0] : '',
        baseSalary: employee.baseSalary
    });
    const [newDocuments, setNewDocuments] = useState([]);

    useEffect(() => {
        fetchTransactions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const fetchTransactions = async () => {
        try {
            const res = await api.get(`/api/employees/${employee._id}/transactions`);
            setTransactions(res.data);
        } catch (err) {
            
        }
    };

    const handleTransaction = (type) => {
        setTransactionType(type);
        setShowPinModal(true);
        setError('');
        setPin('');
        setAmount('');
    };

    const submitTransaction = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const endpoint = transactionType === 'pay' 
                ? `/api/employees/${employee._id}/pay`
                : `/api/employees/${employee._id}/receive`;
            
            const res = await api.post(endpoint, {
                amount: parseFloat(amount),
                username: user.username,
                secretPin: pin
            });
            
            setEmployeeData(res.data.employee);
            setShowPinModal(false);
            setAmount('');
            setPin('');
            fetchTransactions();
        } catch (err) {
            setError(err.response?.data?.msg || 'Transaction failed');
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const formDataToSend = new FormData();
            formDataToSend.append('name', editData.name);
            formDataToSend.append('address', editData.address);
            formDataToSend.append('phone', editData.phone);
            formDataToSend.append('type', editData.type);
            if (editData.type === 'Custom') {
                formDataToSend.append('customType', editData.customType);
            }
            formDataToSend.append('dateOfJoining', editData.dateOfJoining);
            formDataToSend.append('baseSalary', editData.baseSalary);
            
            // Append new documents if any
            newDocuments.forEach((doc) => {
                formDataToSend.append('documents', doc);
            });

            const res = await api.put(`/api/employees/${employee._id}`, formDataToSend, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            
            setEmployeeData(res.data);
            setShowEditModal(false);
            setNewDocuments([]);
        } catch (err) {
            setError(err.response?.data?.msg || 'Update failed');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!deletePin) {
            setError('Please enter your secret PIN');
            return;
        }

        setLoading(true);
        setError('');
        try {
            // Verify PIN first
            await api.post(`/api/employees/verify-pin`, {
                username: user.username,
                secretPin: deletePin
            });

            // If PIN is valid, delete employee
            await api.delete(`/api/employees/${employee._id}`);
            alert('Employee deleted successfully');
            onBack();
        } catch (err) {
            if (err.response?.status === 400) {
                setError('Invalid secret PIN');
            } else {
                setError(err.response?.data?.msg || 'Delete failed');
            }
        } finally {
            setLoading(false);
        }
    };

    const downloadStatement = () => {
        const doc = new jsPDF();
        
        // Add title
        doc.setFontSize(18);
        doc.text('Employee Transaction Statement', 14, 20);
        
        // Add employee details
        doc.setFontSize(12);
        doc.text(`Employee: ${employeeData.name}`, 14, 35);
        doc.text(`Type: ${employeeData.type === 'Custom' ? employeeData.customType : employeeData.type}`, 14, 42);
        doc.text(`Current Balance: ₹${employeeData.balance.toFixed(2)}`, 14, 49);
        doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 56);
        
        // Add transaction table
        const tableData = transactions.map(t => [
            new Date(t.createdAt).toLocaleString(),
            t.type.toUpperCase(),
            `₹${t.amount.toFixed(2)}`,
            `₹${t.balanceBefore.toFixed(2)}`,
            `₹${t.balanceAfter.toFixed(2)}`,
            t.description || '-'
        ]);
        
        autoTable(doc, {
            head: [['Date', 'Type', 'Amount', 'Balance Before', 'Balance After', 'Description']],
            body: tableData,
            startY: 65,
            theme: 'grid',
            headStyles: { fillColor: [97, 218, 251], textColor: [15, 23, 42] },
            styles: { fontSize: 9 },
            columnStyles: {
                0: { cellWidth: 35 },
                1: { cellWidth: 20 },
                2: { cellWidth: 25 },
                3: { cellWidth: 30 },
                4: { cellWidth: 30 },
                5: { cellWidth: 'auto' }
            }
        });
        
        // Save the PDF
        doc.save(`${employeeData.name}_statement.pdf`);
    };

    return (
        <div className="employee-detail-container">
            <button className="back-btn" onClick={onBack}>← Back to Employees</button>
            
            <div className="detail-header">
                <div className="detail-left">
                    <div className="detail-avatar">
                        {employeeData.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="detail-info">
                        <h2>{employeeData.name}</h2>
                        <p className="detail-position">{employeeData.type === 'Custom' ? employeeData.customType : employeeData.type}</p>
                        <p className="detail-contact">📍 {employeeData.address}</p>
                        <p className="detail-contact">📱 {employeeData.phone}</p>
                        <p className="detail-contact">📅 Joined: {new Date(employeeData.dateOfJoining).toLocaleDateString()}</p>
                        <p className="detail-contact">💰 Base Salary: ₹{employeeData.baseSalary}</p>
                        {employeeData.supportingDocuments && employeeData.supportingDocuments.length > 0 && (
                            <div className="documents-section">
                                <p className="detail-contact" style={{ fontWeight: 'bold', marginTop: '10px' }}>📄 Documents:</p>
                                {employeeData.supportingDocuments.map((doc, index) => (
                                    <p key={index} className="document-link">• {doc.originalName}</p>
                                ))}
                            </div>
                        )}
                    </div>
                    {!readOnly && (
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button className="edit-btn" onClick={() => setShowEditModal(true)}>
                                Edit Details
                            </button>
                            <button className="delete-btn" onClick={() => setShowDeleteModal(true)}>
                                🗑️ Delete
                            </button>
                        </div>
                    )}
                </div>
                <div className="detail-right">
                    <div className={`balance-card ${employeeData.balance > 0 ? 'positive' : 'negative'}`}>
                        <span className="balance-label">Current Balance</span>
                        <span className="balance-amount">₹{employeeData.balance.toFixed(2)}</span>
                    </div>
                </div>
            </div>

            {!readOnly && (
                <div className="action-buttons">
                    <button className="action-btn pay-btn" onClick={() => handleTransaction('pay')}>
                        💸 Pay Employee
                    </button>
                    <button className="action-btn receive-btn" onClick={() => handleTransaction('receive')}>
                        💰 Receive Payment
                    </button>
                </div>
            )}

            <div className="transactions-section">
                <div className="transactions-header">
                    <h3>Transaction History</h3>
                    <button className="download-btn" onClick={downloadStatement}>
                        📥 Download Statement
                    </button>
                </div>
                <div className="transactions-list">
                    {transactions.length === 0 ? (
                        <p className="no-transactions">No transactions yet</p>
                    ) : (
                        <table className="transactions-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Type</th>
                                    <th>Amount</th>
                                    <th>Balance Before</th>
                                    <th>Balance After</th>
                                    <th>Description</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.map((transaction) => (
                                    <tr key={transaction._id}>
                                        <td>{new Date(transaction.createdAt).toLocaleString()}</td>
                                        <td>
                                            <span className={`transaction-type ${transaction.type}`}>
                                                {transaction.type.toUpperCase()}
                                            </span>
                                        </td>
                                        <td className="amount">₹{transaction.amount.toFixed(2)}</td>
                                        <td>₹{transaction.balanceBefore.toFixed(2)}</td>
                                        <td>₹{transaction.balanceAfter.toFixed(2)}</td>
                                        <td>{transaction.description}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {showPinModal && (
                <div className="modal-overlay" onClick={() => setShowPinModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{transactionType === 'pay' ? 'Pay Employee' : 'Receive Payment'}</h3>
                            <button className="close-btn" onClick={() => setShowPinModal(false)}>×</button>
                        </div>
                        <form onSubmit={submitTransaction}>
                            <div className="form-group">
                                <label>Amount</label>
                                <input 
                                    type="number" 
                                    step="0.01"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    required
                                    placeholder="Enter amount"
                                />
                            </div>
                            <div className="pin-verification">
                                <p className="pin-message">
                                    To {transactionType} <strong>{employeeData.name}</strong> ₹<strong>{amount || '0'}</strong>, enter your secret pin
                                </p>
                                <input 
                                    type="password" 
                                    value={pin}
                                    onChange={(e) => {
                                        const value = e.target.value.replace(/\D/g, '');
                                        setPin(value);
                                    }}
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    placeholder="Enter your secret pin"
                                    required
                                    className="pin-input"
                                />
                            </div>
                            {error && <div className="error-message">{error}</div>}
                            <button type="submit" className="submit-btn" disabled={loading}>
                                {loading ? 'Processing...' : 'Confirm'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {showEditModal && (
                <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Edit Employee Details</h3>
                            <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
                        </div>
                        <form onSubmit={handleEdit}>
                            <div className="form-group">
                                <label>Name *</label>
                                <input 
                                    type="text" 
                                    value={editData.name}
                                    onChange={(e) => setEditData({...editData, name: e.target.value})}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Address *</label>
                                <textarea 
                                    value={editData.address}
                                    onChange={(e) => setEditData({...editData, address: e.target.value})}
                                    rows="3"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Phone *</label>
                                <input 
                                    type="tel" 
                                    value={editData.phone}
                                    onChange={(e) => setEditData({...editData, phone: e.target.value})}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Type *</label>
                                <select 
                                    value={editData.type}
                                    onChange={(e) => setEditData({...editData, type: e.target.value})}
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
                            {editData.type === 'Custom' && (
                                <div className="form-group">
                                    <label>Custom Type *</label>
                                    <input 
                                        type="text" 
                                        value={editData.customType}
                                        onChange={(e) => setEditData({...editData, customType: e.target.value})}
                                        required
                                    />
                                </div>
                            )}
                            <div className="form-group">
                                <label>Date of Joining *</label>
                                <input 
                                    type="date" 
                                    value={editData.dateOfJoining}
                                    onChange={(e) => setEditData({...editData, dateOfJoining: e.target.value})}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Base Salary *</label>
                                <input 
                                    type="number" 
                                    value={editData.baseSalary}
                                    onChange={(e) => setEditData({...editData, baseSalary: e.target.value})}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Add More Documents</label>
                                <input 
                                    type="file" 
                                    multiple
                                    onChange={(e) => setNewDocuments(Array.from(e.target.files))}
                                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                                />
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
                            {error && <div className="error-message">{error}</div>}
                            <button type="submit" className="submit-btn" disabled={loading}>
                                {loading ? 'Updating...' : 'Update Employee'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
            {/* Delete Confirmation Modal */}
            {showDeleteModal && (
                <div className="modal-overlay" onClick={() => { setShowDeleteModal(false); setDeletePin(''); setError(''); }}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>⚠️ Delete Employee</h3>
                            <button className="close-btn" onClick={() => { setShowDeleteModal(false); setDeletePin(''); setError(''); }}>×</button>
                        </div>
                        <div style={{ padding: '20px 0' }}>
                            <p style={{ color: '#ef4444', fontSize: '16px', marginBottom: '15px', fontWeight: 'bold' }}>
                                Are you sure you want to delete this employee?
                            </p>
                            <p style={{ color: '#94a3b8', marginBottom: '10px' }}>
                                <strong>Employee:</strong> {employeeData.name}
                            </p>
                            <p style={{ color: '#94a3b8', marginBottom: '10px' }}>
                                <strong>Type:</strong> {employeeData.type === 'Custom' ? employeeData.customType : employeeData.type}
                            </p>
                            <p style={{ color: '#94a3b8', marginBottom: '15px' }}>
                                <strong>Current Balance:</strong> ₹{employeeData.balance.toFixed(2)}
                            </p>
                            <p style={{ color: '#fbbf24', fontSize: '14px', marginTop: '20px' }}>
                                ⚠️ This action cannot be undone. All transaction history will be deleted.
                            </p>
                        </div>
                        <div className="pin-verification">
                            <p className="pin-message">
                                To delete <strong>{employeeData.name}</strong>, enter your secret pin
                            </p>
                            <input 
                                type="password" 
                                value={deletePin}
                                onChange={(e) => {
                                    const value = e.target.value.replace(/\D/g, '');
                                    setDeletePin(value);
                                }}
                                inputMode="numeric"
                                pattern="[0-9]*"
                                placeholder="Enter your secret pin"
                                className="pin-input"
                            />
                        </div>
                        {error && <div className="error-message">{error}</div>}
                        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                            <button 
                                className="cancel-btn" 
                                onClick={() => { setShowDeleteModal(false); setDeletePin(''); setError(''); }}
                                disabled={loading}
                            >
                                Cancel
                            </button>
                            <button 
                                className="submit-btn" 
                                style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}
                                onClick={handleDelete}
                                disabled={loading || !deletePin}
                            >
                                {loading ? 'Deleting...' : 'Yes, Delete Employee'}
                            </button>
                        </div>
                    </div>
                </div>
            )}        </div>
    );
};

export default EmployeeDetail;
