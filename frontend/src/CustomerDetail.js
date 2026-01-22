import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import './CustomerDetail.css';

const CustomerDetail = ({ customer, onBack, user }) => {
    const [customerData, setCustomerData] = useState(customer);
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
        name: customer.name,
        address: customer.address,
        phone: customer.phone
    });

    useEffect(() => {
        fetchTransactions();
    }, []);

    const fetchTransactions = async () => {
        try {
            const res = await axios.get(`http://localhost:5000/api/customers/${customer._id}/transactions`);
            setTransactions(res.data);
        } catch (err) {
            console.error('Error fetching transactions:', err);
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
                ? `http://localhost:5000/api/customers/${customer._id}/pay`
                : `http://localhost:5000/api/customers/${customer._id}/receive`;
            
            const res = await axios.post(endpoint, {
                amount: parseFloat(amount),
                username: user.username,
                secretPin: pin
            });
            
            setCustomerData(res.data.customer);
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
            const res = await axios.put(`http://localhost:5000/api/customers/${customer._id}`, editData);
            
            setCustomerData(res.data);
            setShowEditModal(false);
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
            await axios.post('http://localhost:5000/api/customers/verify-pin', {
                username: user.username,
                secretPin: deletePin
            });

            // If PIN is valid, delete customer
            await axios.delete(`http://localhost:5000/api/customers/${customer._id}`);
            alert('Customer deleted successfully');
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
        doc.text('Customer Transaction Statement', 14, 20);
        
        // Add customer details
        doc.setFontSize(12);
        doc.text(`Customer: ${customerData.name}`, 14, 35);
        doc.text(`Phone: ${customerData.phone}`, 14, 42);
        doc.text(`Current Balance: ₹${customerData.balance.toFixed(2)}`, 14, 49);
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
        doc.save(`${customerData.name}_statement.pdf`);
    };

    return (
        <div className="Customer-detail-container">
            <button className="back-btn" onClick={onBack}>← Back to Customers</button>
            
            <div className="detail-header">
                <div className="detail-left">
                    <div className="detail-avatar">
                        {customerData.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="detail-info">
                        <h2>{customerData.name}</h2>
                        <p className="detail-contact">📍 {customerData.address}</p>
                        <p className="detail-contact">📱 {customerData.phone}</p>
                    </div>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <button className="edit-btn" onClick={() => setShowEditModal(true)}>
                            Edit Details
                        </button>
                        <button className="delete-btn" onClick={() => setShowDeleteModal(true)}>
                            🗑️ Delete
                        </button>
                    </div>
                </div>
                <div className="detail-right">
                    <div className={`balance-card ${customerData.balance > 0 ? 'positive' : 'negative'}`}>
                        <span className="balance-label">Current Balance</span>
                        <span className="balance-amount">₹{customerData.balance.toFixed(2)}</span>
                    </div>
                </div>
            </div>

            <div className="action-buttons">
                <button className="action-btn pay-btn" onClick={() => handleTransaction('pay')}>
                    💸 Pay Customer
                </button>
                <button className="action-btn receive-btn" onClick={() => handleTransaction('receive')}>
                    💰 Receive Payment
                </button>
            </div>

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
                            <h3>{transactionType === 'pay' ? 'Pay Customer' : 'Receive Payment'}</h3>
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
                                    To {transactionType} <strong>{customerData.name}</strong> ₹<strong>{amount || '0'}</strong>, enter your secret pin
                                </p>
                                <input 
                                    type="password" 
                                    value={pin}
                                    onChange={(e) => setPin(e.target.value)}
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
                            <h3>Edit Customer Details</h3>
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
                            {error && <div className="error-message">{error}</div>}
                            <button type="submit" className="submit-btn" disabled={loading}>
                                {loading ? 'Updating...' : 'Update Customer'}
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
                            <h3>⚠️ Delete Customer</h3>
                            <button className="close-btn" onClick={() => { setShowDeleteModal(false); setDeletePin(''); setError(''); }}>×</button>
                        </div>
                        <div style={{ padding: '20px 0' }}>
                            <p style={{ color: '#ef4444', fontSize: '16px', marginBottom: '15px', fontWeight: 'bold' }}>
                                Are you sure you want to delete this Customer?
                            </p>
                            <p style={{ color: '#94a3b8', marginBottom: '10px' }}>
                                <strong>Customer:</strong> {customerData.name}
                            </p>
                            <p style={{ color: '#94a3b8', marginBottom: '15px' }}>
                                <strong>Current Balance:</strong> ₹{customerData.balance.toFixed(2)}
                            </p>
                            <p style={{ color: '#fbbf24', fontSize: '14px', marginTop: '20px' }}>
                                ⚠️ This action cannot be undone. All transaction history will be deleted.
                            </p>
                        </div>
                        <div className="pin-verification">
                            <p className="pin-message">
                                To delete <strong>{customerData.name}</strong>, enter your secret pin
                            </p>
                            <input 
                                type="password" 
                                value={deletePin}
                                onChange={(e) => setDeletePin(e.target.value)}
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
                                {loading ? 'Deleting...' : 'Yes, Delete Customer'}
                            </button>
                        </div>
                    </div>
                </div>
            )}        </div>
    );
};

export default CustomerDetail;
