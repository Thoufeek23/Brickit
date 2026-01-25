import React, { useState, useEffect } from 'react';
import api from '../../api';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import './ShopDetail.css';

const ShopDetail = ({ shop, onBack, user }) => {
    const [shopData, setShopData] = useState(shop);
    const [transactions, setTransactions] = useState([]);
    const [purchases, setPurchases] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [showAddPurchaseModal, setShowAddPurchaseModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showPayModal, setShowPayModal] = useState(false);
    const [showEditPurchaseModal, setShowEditPurchaseModal] = useState(false);
    const [showDeletePurchaseModal, setShowDeletePurchaseModal] = useState(false);
    const [purchaseToEdit, setPurchaseToEdit] = useState(null);
    const [purchaseToDelete, setPurchaseToDelete] = useState(null);
    const [selectedPurchases, setSelectedPurchases] = useState([]);
    const [paymentType, setPaymentType] = useState('selected'); // 'selected' or 'custom'
    const [customAmount, setCustomAmount] = useState('');
    const [pin, setPin] = useState('');
    const [deletePin, setDeletePin] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [purchaseData, setPurchaseData] = useState({
        item: '',
        date: new Date().toISOString().split('T')[0],
        amount: '',
        orderedBy: ''
    });
    const [editData, setEditData] = useState({
        name: shop.name,
        address: shop.address,
        phone: shop.phone
    });

    useEffect(() => {
        fetchTransactions();
        fetchPurchases();
        fetchEmployees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const fetchTransactions = async () => {
        try {
            const res = await api.get(`/api/shops/${shop._id}/transactions`);
            setTransactions(res.data);
        } catch (err) {
            
        }
    };

    const fetchPurchases = async () => {
        try {
            const res = await api.get(`/api/shops/${shop._id}/purchases`);
            setPurchases(res.data);
        } catch (err) {
            
        }
    };

    const fetchEmployees = async () => {
        try {
            const res = await api.get('/api/employees');
            setEmployees(res.data);
        } catch (err) {
            
        }
    };

    const handleAddPurchase = () => {
        setShowAddPurchaseModal(true);
        setError('');
        setPin('');
        setPurchaseData({
            item: '',
            date: new Date().toISOString().split('T')[0],
            amount: '',
            orderedBy: ''
        });
    };

    const submitPurchase = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const res = await api.post(`/api/shops/${shop._id}/purchases`, {
                ...purchaseData,
                username: user.username,
                secretPin: pin
            });
            
            setShopData(res.data.shop);
            setShowAddPurchaseModal(false);
            setPurchaseData({ item: '', date: new Date().toISOString().split('T')[0], amount: '', orderedBy: '' });
            setPin('');
            fetchPurchases();
            fetchTransactions();
        } catch (err) {
            setError(err.response?.data?.msg || 'Failed to add purchase');
        } finally {
            setLoading(false);
        }
    };

    const handlePaySelected = () => {
        const unpaidPurchases = purchases.filter(p => !p.isPaid);
        if (unpaidPurchases.length === 0) {
            alert('No unpaid purchases');
            return;
        }
        setSelectedPurchases(unpaidPurchases.map(p => p._id));
        setPaymentType('selected');
        setCustomAmount('');
        setShowPayModal(true);
        setError('');
        setPin('');
    };

    const togglePurchaseSelection = (purchaseId) => {
        setSelectedPurchases(prev => {
            if (prev.includes(purchaseId)) {
                return prev.filter(id => id !== purchaseId);
            } else {
                return [...prev, purchaseId];
            }
        });
    };

    const submitPayment = async (e) => {
        e.preventDefault();
        
        if (paymentType === 'selected' && selectedPurchases.length === 0) {
            setError('Please select at least one purchase');
            return;
        }
        
        if (paymentType === 'custom' && (!customAmount || parseFloat(customAmount) <= 0)) {
            setError('Please enter a valid custom amount');
            return;
        }
        
        setLoading(true);
        setError('');
        try {
            let res;
            if (paymentType === 'custom') {
                res = await api.post(`/api/shops/${shop._id}/receive`, {
                    amount: parseFloat(customAmount),
                    username: user.username,
                    secretPin: pin
                });
            } else {
                res = await api.post(`/api/shops/${shop._id}/pay-purchases`, {
                    purchaseIds: selectedPurchases,
                    username: user.username,
                    secretPin: pin
                });
            }
            
            setShopData(res.data.shop);
            setShowPayModal(false);
            setSelectedPurchases([]);
            setCustomAmount('');
            setPaymentType('selected');
            setPin('');
            fetchPurchases();
            fetchTransactions();
        } catch (err) {
            setError(err.response?.data?.msg || 'Payment failed');
        } finally {
            setLoading(false);
        }
    };

    const handleEditPurchase = (purchase) => {
        setPurchaseToEdit(purchase);
        setPurchaseData({
            item: purchase.item,
            date: new Date(purchase.date).toISOString().split('T')[0],
            amount: purchase.amount.toString(),
            orderedBy: purchase.orderedBy?._id || ''
        });
        setShowEditPurchaseModal(true);
        setError('');
        setPin('');
    };

    const submitEditPurchase = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await api.put(`/api/shops/${shop._id}/purchases/${purchaseToEdit._id}`, {
                ...purchaseData,
                username: user.username,
                secretPin: pin
            });
            
            setShowEditPurchaseModal(false);
            setPurchaseToEdit(null);
            setPurchaseData({ item: '', date: new Date().toISOString().split('T')[0], amount: '', orderedBy: '' });
            setPin('');
            fetchPurchases();
            fetchTransactions();
        } catch (err) {
            setError(err.response?.data?.msg || 'Failed to update purchase');
        } finally {
            setLoading(false);
        }
    };

    const handleDeletePurchase = (purchase) => {
        setPurchaseToDelete(purchase);
        setShowDeletePurchaseModal(true);
        setError('');
        setDeletePin('');
    };

    const submitDeletePurchase = async () => {
        if (!deletePin) {
            setError('Please enter your secret PIN');
            return;
        }

        setLoading(true);
        setError('');
        try {
            await api.delete(`/api/shops/${shop._id}/purchases/${purchaseToDelete._id}`, {
                data: {
                    username: user.username,
                    secretPin: deletePin
                }
            });
            
            setShowDeletePurchaseModal(false);
            setPurchaseToDelete(null);
            setDeletePin('');
            fetchPurchases();
            fetchTransactions();
            // Refresh shop data to get updated balance
            const res = await api.get(`/api/shops/${shop._id}`);
            setShopData(res.data);
        } catch (err) {
            if (err.response?.status === 400) {
                setError('Invalid secret PIN');
            } else {
                setError(err.response?.data?.msg || 'Failed to delete purchase');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const res = await api.put(`/api/shops/${shop._id}`, editData);
            
            setShopData(res.data);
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
            await api.post(`/api/customers/verify-pin`, {
                username: user.username,
                secretPin: deletePin
            });

            // If PIN is valid, delete shop
            await api.delete(`/api/shops/${shop._id}`);
            alert('Shop deleted successfully');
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
        doc.text('Shop Transaction Statement', 14, 20);
        
        // Add shop details
        doc.setFontSize(12);
        doc.text(`Shop: ${shopData.name}`, 14, 35);
        doc.text(`Phone: ${shopData.phone}`, 14, 42);
        doc.text(`Current Balance: ₹${shopData.balance.toFixed(2)}`, 14, 49);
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
        doc.save(`${shopData.name}_statement.pdf`);
    };

    return (
        <div className="shop-detail-container">
            <button className="back-btn" onClick={onBack}>← Back to Shops</button>
            
            <div className="detail-header">
                <div className="detail-left">
                    <div className="detail-avatar">
                        {shopData.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="detail-info">
                        <h2>{shopData.name}</h2>
                        <p className="detail-contact">📍 {shopData.address}</p>
                        <p className="detail-contact">📱 {shopData.phone}</p>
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
                    <div className={`balance-card ${shopData.balance > 0 ? 'positive' : 'negative'}`}>
                        <span className="balance-label">Current Balance</span>
                        <span className="balance-amount">₹{shopData.balance.toFixed(2)}</span>
                    </div>
                </div>
            </div>

            <div className="action-buttons">
                <button className="action-btn pay-btn" onClick={handlePaySelected}>
                    💸 Pay Shop
                </button>
                <button className="action-btn receive-btn" onClick={handleAddPurchase}>
                    🛒 Add Purchase
                </button>
            </div>

            <div className="purchases-section">
                <h3>Purchases</h3>
                <div className="purchases-list">
                    {purchases.length === 0 ? (
                        <p className="no-purchases">No purchases yet</p>
                    ) : (
                        <table className="purchases-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Item</th>
                                    <th>Ordered By</th>
                                    <th>Amount</th>
                                    <th>Paid</th>
                                    <th>Remaining</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {purchases.map((purchase) => {
                                    const remaining = purchase.amount - purchase.amountPaid;
                                    return (
                                        <tr key={purchase._id} className={purchase.isPaid ? 'paid' : 'unpaid'}>
                                            <td>{new Date(purchase.date).toLocaleDateString()}</td>
                                            <td>{purchase.item}</td>
                                            <td>{purchase.orderedBy?.name || '-'}</td>
                                            <td className="amount">₹{purchase.amount.toFixed(2)}</td>
                                            <td>₹{purchase.amountPaid.toFixed(2)}</td>
                                            <td className={remaining > 0 ? 'amount-due' : ''}>
                                                ₹{remaining.toFixed(2)}
                                            </td>
                                            <td>
                                                <span className={`status-badge ${purchase.isPaid ? 'paid' : 'unpaid'}`}>
                                                    {purchase.isPaid ? 'Paid' : 'Unpaid'}
                                                </span>
                                            </td>
                                            <td>
                                                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                                                    <button 
                                                        className="edit-purchase-btn"
                                                        onClick={() => handleEditPurchase(purchase)}
                                                        title="Edit Purchase"
                                                    >
                                                        ✏️
                                                    </button>
                                                    <button 
                                                        className="delete-purchase-btn"
                                                        onClick={() => handleDeletePurchase(purchase)}
                                                        title="Delete Purchase"
                                                    >
                                                        🗑️
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </div>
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
                                                {transaction.type === 'pay' ? 'PAID' : transaction.type.toUpperCase()}
                                            </span>
                                        </td>
                                        <td className={`amount ${transaction.type === 'receive' || transaction.type === 'payment' ? 'positive' : 'negative'}`}>
                                            {(transaction.type === 'receive' || transaction.type === 'payment') ? '+' : '-'}₹{transaction.amount.toFixed(2)}
                                        </td>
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

            {showAddPurchaseModal && (
                <div className="modal-overlay" onClick={() => setShowAddPurchaseModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Add Purchase</h3>
                            <button className="close-btn" onClick={() => setShowAddPurchaseModal(false)}>×</button>
                        </div>
                        <form onSubmit={submitPurchase}>
                            <div className="form-group">
                                <label>Item *</label>
                                <input 
                                    type="text" 
                                    value={purchaseData.item}
                                    onChange={(e) => setPurchaseData({...purchaseData, item: e.target.value})}
                                    required
                                    placeholder="Enter item name"
                                />
                            </div>
                            <div className="form-group">
                                <label>Date *</label>
                                <input 
                                    type="date" 
                                    value={purchaseData.date}
                                    onChange={(e) => setPurchaseData({...purchaseData, date: e.target.value})}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Amount *</label>
                                <input 
                                    type="number" 
                                    step="0.01"
                                    value={purchaseData.amount}
                                    onChange={(e) => setPurchaseData({...purchaseData, amount: e.target.value})}
                                    required
                                    placeholder="Enter amount"
                                />
                            </div>
                            <div className="form-group">
                                <label>Ordered By</label>
                                <select
                                    value={purchaseData.orderedBy}
                                    onChange={(e) => setPurchaseData({...purchaseData, orderedBy: e.target.value})}
                                    className="employee-select"
                                >
                                    <option value="">Select Employee (Optional)</option>
                                    {employees.map(emp => (
                                        <option key={emp._id} value={emp._id}>
                                            {emp.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="pin-verification">
                                <p className="pin-message">
                                    Enter your secret pin to add purchase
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
                                {loading ? 'Adding...' : 'Add Purchase'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {showPayModal && (
                <div className="modal-overlay" onClick={() => setShowPayModal(false)}>
                    <div className="modal-content large" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Pay for Purchases</h3>
                            <button className="close-btn" onClick={() => setShowPayModal(false)}>×</button>
                        </div>
                        <form onSubmit={submitPayment}>
                            <div className="payment-type-selection">
                                <div className="form-group">
                                    <label>Payment Type</label>
                                    <div className="payment-type-options">
                                        <label className="payment-option">
                                            <input
                                                type="radio"
                                                name="paymentType"
                                                value="selected"
                                                checked={paymentType === 'selected'}
                                                onChange={(e) => setPaymentType(e.target.value)}
                                            />
                                            <span>Pay Selected Purchases</span>
                                        </label>
                                        <label className="payment-option">
                                            <input
                                                type="radio"
                                                name="paymentType"
                                                value="custom"
                                                checked={paymentType === 'custom'}
                                                onChange={(e) => setPaymentType(e.target.value)}
                                            />
                                            <span>Custom Payment</span>
                                        </label>
                                    </div>
                                </div>
                            </div>
                            
                            {paymentType === 'custom' ? (
                                <div className="custom-payment-section">
                                    <div className="form-group">
                                        <label>Payment Amount *</label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={customAmount}
                                            onChange={(e) => setCustomAmount(e.target.value)}
                                            placeholder="Enter payment amount"
                                            required
                                        />
                                    </div>
                                    <p className="payment-info">This will add the amount to the shop's balance.</p>
                                </div>
                            ) : (
                            <div className="purchase-selection">
                                <p className="selection-info">Select purchases to pay:</p>
                                {purchases.filter(p => !p.isPaid).length === 0 ? (
                                    <p className="no-purchases">All purchases are paid</p>
                                ) : (
                                    <div className="purchase-list">
                                        {purchases.filter(p => !p.isPaid).map((purchase) => {
                                            const remaining = purchase.amount - purchase.amountPaid;
                                            return (
                                                <div key={purchase._id} className="purchase-item">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedPurchases.includes(purchase._id)}
                                                        onChange={() => togglePurchaseSelection(purchase._id)}
                                                    />
                                                    <div className="purchase-details">
                                                        <span className="purchase-date">
                                                            {new Date(purchase.date).toLocaleDateString()}
                                                        </span>
                                                        <span className="purchase-item-name">{purchase.item}</span>
                                                        <span className="purchase-amount">₹{remaining.toFixed(2)}</span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                                {selectedPurchases.length > 0 && (
                                    <div className="total-amount">
                                        <strong>Total to Pay:</strong> ₹
                                        {purchases
                                            .filter(p => selectedPurchases.includes(p._id))
                                            .reduce((sum, p) => sum + (p.amount - p.amountPaid), 0)
                                            .toFixed(2)}
                                    </div>
                                )}
                            </div>
                            )}
                            <div className="pin-verification">
                                <p className="pin-message">
                                    Enter your secret pin to confirm payment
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
                            <button type="submit" className="submit-btn" disabled={loading || (paymentType === 'selected' && selectedPurchases.length === 0) || (paymentType === 'custom' && !customAmount)}>
                                {loading ? 'Processing...' : paymentType === 'custom' ? 'Process Payment' : 'Confirm Payment'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {showEditModal && (
                <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Edit Shop Details</h3>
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
                                {loading ? 'Updating...' : 'Update Shop'}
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
                            <h3>⚠️ Delete Shop</h3>
                            <button className="close-btn" onClick={() => { setShowDeleteModal(false); setDeletePin(''); setError(''); }}>×</button>
                        </div>
                        <div style={{ padding: '20px 0' }}>
                            <p style={{ color: '#ef4444', fontSize: '16px', marginBottom: '15px', fontWeight: 'bold' }}>
                                Are you sure you want to delete this Shop?
                            </p>
                            <p style={{ color: '#94a3b8', marginBottom: '10px' }}>
                                <strong>Shop:</strong> {shopData.name}
                            </p>
                            <p style={{ color: '#94a3b8', marginBottom: '15px' }}>
                                <strong>Current Balance:</strong> ₹{shopData.balance.toFixed(2)}
                            </p>
                            <p style={{ color: '#fbbf24', fontSize: '14px', marginTop: '20px' }}>
                                ⚠️ This action cannot be undone. All transaction history will be deleted.
                            </p>
                        </div>
                        <div className="pin-verification">
                            <p className="pin-message">
                                To delete <strong>{shopData.name}</strong>, enter your secret pin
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
                                {loading ? 'Deleting...' : 'Yes, Delete Shop'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showEditPurchaseModal && purchaseToEdit && (
                <div className="modal-overlay" onClick={() => { setShowEditPurchaseModal(false); setPurchaseToEdit(null); }}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Edit Purchase</h3>
                            <button className="close-btn" onClick={() => { setShowEditPurchaseModal(false); setPurchaseToEdit(null); }}>×</button>
                        </div>
                        <form onSubmit={submitEditPurchase}>
                            <div className="form-group">
                                <label>Item *</label>
                                <input 
                                    type="text" 
                                    value={purchaseData.item}
                                    onChange={(e) => setPurchaseData({...purchaseData, item: e.target.value})}
                                    required
                                    placeholder="Enter item name"
                                />
                            </div>
                            <div className="form-group">
                                <label>Date *</label>
                                <input 
                                    type="date" 
                                    value={purchaseData.date}
                                    onChange={(e) => setPurchaseData({...purchaseData, date: e.target.value})}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Amount *</label>
                                <input 
                                    type="number" 
                                    step="0.01"
                                    value={purchaseData.amount}
                                    onChange={(e) => setPurchaseData({...purchaseData, amount: e.target.value})}
                                    required
                                    placeholder="Enter amount"
                                />
                            </div>
                            <div className="form-group">
                                <label>Ordered By</label>
                                <select
                                    value={purchaseData.orderedBy}
                                    onChange={(e) => setPurchaseData({...purchaseData, orderedBy: e.target.value})}
                                    className="employee-select"
                                >
                                    <option value="">Select Employee (Optional)</option>
                                    {employees.map(emp => (
                                        <option key={emp._id} value={emp._id}>
                                            {emp.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="pin-verification">
                                <p className="pin-message">
                                    Enter your secret pin to update purchase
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
                                {loading ? 'Updating...' : 'Update Purchase'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {showDeletePurchaseModal && purchaseToDelete && (
                <div className="modal-overlay" onClick={() => { setShowDeletePurchaseModal(false); setPurchaseToDelete(null); setDeletePin(''); setError(''); }}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>⚠️ Delete Purchase</h3>
                            <button className="close-btn" onClick={() => { setShowDeletePurchaseModal(false); setPurchaseToDelete(null); setDeletePin(''); setError(''); }}>×</button>
                        </div>
                        <div style={{ padding: '20px 0' }}>
                            <p style={{ color: '#ef4444', fontSize: '16px', marginBottom: '15px', fontWeight: 'bold' }}>
                                Are you sure you want to delete this purchase?
                            </p>
                            <p style={{ color: '#94a3b8', marginBottom: '10px' }}>
                                <strong>Item:</strong> {purchaseToDelete.item}
                            </p>
                            <p style={{ color: '#94a3b8', marginBottom: '10px' }}>
                                <strong>Date:</strong> {new Date(purchaseToDelete.date).toLocaleDateString()}
                            </p>
                            <p style={{ color: '#94a3b8', marginBottom: '15px' }}>
                                <strong>Amount:</strong> ₹{purchaseToDelete.amount.toFixed(2)}
                            </p>
                            <p style={{ color: '#fbbf24', fontSize: '14px', marginTop: '20px' }}>
                                ⚠️ This action cannot be undone. The balance will be adjusted automatically.
                            </p>
                        </div>
                        <div className="pin-verification">
                            <p className="pin-message">
                                To delete <strong>{purchaseToDelete.item}</strong>, enter your secret pin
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
                                onClick={() => { setShowDeletePurchaseModal(false); setPurchaseToDelete(null); setDeletePin(''); setError(''); }}
                                disabled={loading}
                            >
                                Cancel
                            </button>
                            <button 
                                className="submit-btn" 
                                style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}
                                onClick={submitDeletePurchase}
                                disabled={loading || !deletePin}
                            >
                                {loading ? 'Deleting...' : 'Yes, Delete Purchase'}
                            </button>
                        </div>
                    </div>
                </div>
            )}        </div>
    );
};

export default ShopDetail;
