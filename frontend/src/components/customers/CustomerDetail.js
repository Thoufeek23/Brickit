import React, { useState, useEffect } from 'react';
import api from '../../api';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import './CustomerDetail.css';

const CustomerDetail = ({ customer, onBack, user }) => {
    const [customerData, setCustomerData] = useState(customer);
    const [transactions, setTransactions] = useState([]);
    const [orders, setOrders] = useState([]);
    const [showPinModal, setShowPinModal] = useState(false);
    const [showAddOrderModal, setShowAddOrderModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showDeleteTransactionModal, setShowDeleteTransactionModal] = useState(false);
    const [showEditOrderModal, setShowEditOrderModal] = useState(false);
    const [showDeleteOrderModal, setShowDeleteOrderModal] = useState(false);
    const [transactionType, setTransactionType] = useState('');
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [selectedTransaction, setSelectedTransaction] = useState(null);
    const [orderToEdit, setOrderToEdit] = useState(null);
    const [orderToDelete, setOrderToDelete] = useState(null);
    const [amount, setAmount] = useState('');
    const [pin, setPin] = useState('');
    const [deletePin, setDeletePin] = useState('');
    const [deleteTransactionPin, setDeleteTransactionPin] = useState('');
    const [editOrderPin, setEditOrderPin] = useState('');
    const [deleteOrderPin, setDeleteOrderPin] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [orderData, setOrderData] = useState({
        date: new Date().toISOString().split('T')[0],
        numberOfBricks: '',
        totalAmount: '',
        advancePaid: '0'
    });
    const [editOrderData, setEditOrderData] = useState({
        date: '',
        numberOfBricks: '',
        totalAmount: '',
        advancePaid: ''
    });
    const [editData, setEditData] = useState({
        name: customer.name,
        address: customer.address,
        phone: customer.phone
    });

    useEffect(() => {
        fetchTransactions();
        fetchOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const fetchTransactions = async () => {
        try {
            const res = await api.get(`/api/customers/${customer._id}/transactions`);
            setTransactions(res.data);
        } catch (err) {
            console.error('Error fetching transactions:', err);
        }
    };

    const fetchOrders = async () => {
        try {
            const res = await api.get(`/api/customers/${customer._id}/orders`);
            setOrders(res.data);
        } catch (err) {
            console.error('Error fetching orders:', err);
        }
    };

    const handleTransaction = (type) => {
        setTransactionType(type);
        setShowPinModal(true);
        setError('');
        setPin('');
        setAmount('');
        setSelectedOrder(null);
    };

    const handleAddOrder = () => {
        setShowAddOrderModal(true);
        setError('');
        setPin('');
        setOrderData({
            date: new Date().toISOString().split('T')[0],
            numberOfBricks: '',
            totalAmount: '',
            advancePaid: '0'
        });
    };

    const submitOrder = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const res = await api.post(`/api/customers/${customer._id}/orders`, {
                ...orderData,
                username: user.username,
                secretPin: pin
            });
            
            setCustomerData(res.data.customer);
            setShowAddOrderModal(false);
            setPin('');
            fetchTransactions();
            fetchOrders();
        } catch (err) {
            setError(err.response?.data?.msg || 'Failed to create order');
        } finally {
            setLoading(false);
        }
    };

    const submitTransaction = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            let res;
            
            if (transactionType === 'receive' && selectedOrder) {
                // Payment for specific order
                res = await api.post(
                    `/api/customers/${customer._id}/orders/${selectedOrder._id}/pay`,
                    {
                        amount: parseFloat(amount),
                        username: user.username,
                        secretPin: pin
                    }
                );
            } else {
                // General payment/receive
                const endpoint = transactionType === 'pay' 
                    ? `/api/customers/${customer._id}/pay`
                    : `/api/customers/${customer._id}/receive`;
                
                res = await api.post(endpoint, {
                    amount: parseFloat(amount),
                    username: user.username,
                    secretPin: pin
                });
            }
            
            setCustomerData(res.data.customer);
            setShowPinModal(false);
            setAmount('');
            setPin('');
            setSelectedOrder(null);
            fetchTransactions();
            fetchOrders();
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
            const res = await api.put(`/api/customers/${customer._id}`, editData);
            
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
            await api.post('/api/customers/verify-pin', {
                username: user.username,
                secretPin: deletePin
            });

            // If PIN is valid, delete customer
            await api.delete(`/api/customers/${customer._id}`);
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

    const handleDeleteTransaction = async () => {
        if (!deleteTransactionPin) {
            setError('Please enter your secret PIN');
            return;
        }

        setLoading(true);
        setError('');
        try {
            const res = await api.delete(
                `/api/customers/${customer._id}/transactions/${selectedTransaction._id}`,
                {
                    data: {
                        username: user.username,
                        secretPin: deleteTransactionPin
                    }
                }
            );
            
            setCustomerData(res.data.customer);
            setShowDeleteTransactionModal(false);
            setSelectedTransaction(null);
            setDeleteTransactionPin('');
            fetchTransactions();
            fetchOrders();
        } catch (err) {
            if (err.response?.status === 400) {
                setError('Invalid secret PIN');
            } else {
                setError(err.response?.data?.msg || 'Failed to delete transaction');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleEditOrder = (order) => {
        if (order.status === 'closed') {
            alert('Cannot edit a completed delivery order');
            return;
        }
        if (order.balanceAmount === 0) {
            alert('Cannot edit a fully paid order');
            return;
        }
        setOrderToEdit(order);
        setEditOrderData({
            date: order.date.split('T')[0],
            numberOfBricks: order.numberOfBricks.toString(),
            totalAmount: order.totalAmount.toString(),
            advancePaid: order.advancePaid.toString()
        });
        setShowEditOrderModal(true);
        setError('');
        setEditOrderPin('');
    };

    const handleUpdateOrder = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const res = await api.put(
                `/api/customers/${customer._id}/orders/${orderToEdit._id}`,
                {
                    ...editOrderData,
                    username: user.username,
                    secretPin: editOrderPin
                }
            );
            
            setCustomerData(res.data.customer);
            setShowEditOrderModal(false);
            setOrderToEdit(null);
            setEditOrderPin('');
            fetchOrders();
            fetchTransactions();
        } catch (err) {
            setError(err.response?.data?.msg || 'Failed to update order');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteOrder = async () => {
        if (!deleteOrderPin) {
            setError('Please enter your secret PIN');
            return;
        }

        setLoading(true);
        setError('');
        try {
            const res = await api.delete(
                `/api/customers/${customer._id}/orders/${orderToDelete._id}`,
                {
                    data: {
                        username: user.username,
                        secretPin: deleteOrderPin
                    }
                }
            );
            
            setCustomerData(res.data.customer);
            setShowDeleteOrderModal(false);
            setOrderToDelete(null);
            setDeleteOrderPin('');
            fetchOrders();
            fetchTransactions();
        } catch (err) {
            if (err.response?.status === 400) {
                setError('Invalid secret PIN');
            } else {
                setError(err.response?.data?.msg || 'Failed to delete order');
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
        <div className="customer-detail-container">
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
                    <div className={`balance-card ${customerData.balance < 0 ? 'positive' : 'negative'}`}>
                        <span className="balance-label">Current Balance</span>
                        <span className="balance-amount">₹{customerData.balance.toFixed(2)}</span>
                        <span className="balance-status">
                            {customerData.balance > 0 ? 'Customer owes us' : customerData.balance < 0 ? 'We owe customer' : 'Settled'}
                        </span>
                    </div>
                </div>
            </div>

            <div className="action-buttons">
                <button className="action-btn add-order-btn" onClick={handleAddOrder}>
                    📦 Add Order
                </button>
                <button className="action-btn receive-btn" onClick={() => handleTransaction('pay')}>
                    💰 Receive Payment
                </button>
            </div>

            {orders.length > 0 && (
                <div className="orders-carousel-section">
                    <h3 className="orders-carousel-title">Customer Orders</h3>
                    <div className="orders-carousel">
                        {orders.map((order) => (
                            <div key={order._id} className={`order-card-mini ${order.status}`}>
                                <div className="order-card-header">
                                    <span className="order-date">{new Date(order.date).toLocaleDateString()}</span>
                                    <div className="order-actions">
                                        <button 
                                            className="order-edit-btn"
                                            onClick={() => handleEditOrder(order)}
                                            title={order.status === 'closed' ? 'Cannot edit completed delivery' : order.balanceAmount === 0 ? 'Cannot edit fully paid order' : 'Edit order'}
                                            style={{ opacity: (order.status === 'closed' || order.balanceAmount === 0) ? 0.5 : 1, cursor: (order.status === 'closed' || order.balanceAmount === 0) ? 'not-allowed' : 'pointer' }}
                                        >
                                            ✏️
                                        </button>
                                        <button 
                                            className="order-delete-btn"
                                            onClick={() => {
                                                if (order.status === 'closed') {
                                                    alert('Cannot delete a completed delivery order');
                                                    return;
                                                }
                                                if (order.balanceAmount === 0) {
                                                    alert('Cannot delete a fully paid order');
                                                    return;
                                                }
                                                setOrderToDelete(order);
                                                setShowDeleteOrderModal(true);
                                                setError('');
                                                setDeleteOrderPin('');
                                            }}
                                            title={order.status === 'closed' ? 'Cannot delete completed delivery' : order.balanceAmount === 0 ? 'Cannot delete fully paid order' : 'Delete order'}
                                            style={{ opacity: (order.status === 'closed' || order.balanceAmount === 0) ? 0.5 : 1, cursor: (order.status === 'closed' || order.balanceAmount === 0) ? 'not-allowed' : 'pointer' }}
                                        >
                                            🗑️
                                        </button>
                                    </div>
                                </div>
                                <div className="order-card-body">
                                    <p><strong>{order.numberOfBricks}</strong> bricks</p>
                                    <p className="order-amount">₹{order.totalAmount.toFixed(2)}</p>
                                    <p className="order-balance">Balance: ₹{order.balanceAmount.toFixed(2)}</p>
                                    <span className={`order-status-badge ${order.status}`}>
                                        {order.status.toUpperCase()}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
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
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.map((transaction) => (
                                    <tr key={transaction._id}>
                                        <td>{new Date(transaction.createdAt).toLocaleString()}</td>
                                        <td>
                                            <span className={`transaction-type ${transaction.type}`}>
                                                {transaction.type === 'pay' ? 'PAID' : transaction.type === 'receive' ? 'PENDING' : transaction.type.toUpperCase()}
                                            </span>
                                        </td>
                                        <td className="amount">₹{transaction.amount.toFixed(2)}</td>
                                        <td>₹{transaction.balanceBefore.toFixed(2)}</td>
                                        <td>₹{transaction.balanceAfter.toFixed(2)}</td>
                                        <td>{transaction.description}</td>
                                        <td>
                                            <button 
                                                className="delete-transaction-btn"
                                                onClick={() => {
                                                    setSelectedTransaction(transaction);
                                                    setShowDeleteTransactionModal(true);
                                                    setError('');
                                                    setDeleteTransactionPin('');
                                                }}
                                                title="Delete transaction"
                                            >
                                                🗑️
                                            </button>
                                        </td>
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
                            <h3>Receive Payment</h3>
                            <button className="close-btn" onClick={() => setShowPinModal(false)}>×</button>
                        </div>
                        <form onSubmit={submitTransaction}>
                            {orders.filter(o => o.balanceAmount > 0).length > 0 && (
                                <div className="form-group">
                                    <label>Select Order (Optional)</label>
                                    <select 
                                        value={selectedOrder?._id || ''}
                                        onChange={(e) => {
                                            const order = orders.find(o => o._id === e.target.value);
                                            setSelectedOrder(order);
                                            if (order) {
                                                setAmount(order.balanceAmount.toString());
                                            }
                                        }}
                                    >
                                        <option value="">General Payment</option>
                                        {orders
                                            .filter(o => o.balanceAmount > 0)
                                            .map(order => (
                                                <option key={order._id} value={order._id}>
                                                    {new Date(order.date).toLocaleDateString()} - {order.numberOfBricks} bricks - Balance: ₹{order.balanceAmount.toFixed(2)}
                                                </option>
                                            ))
                                        }
                                    </select>
                                </div>
                            )}
                            {selectedOrder && (
                                <div className="order-details">
                                    <p><strong>Order Date:</strong> {new Date(selectedOrder.date).toLocaleDateString()}</p>
                                    <p><strong>Number of Bricks:</strong> {selectedOrder.numberOfBricks}</p>
                                    <p><strong>Total Amount:</strong> ₹{selectedOrder.totalAmount.toFixed(2)}</p>
                                    <p><strong>Advance Paid:</strong> ₹{selectedOrder.advancePaid.toFixed(2)}</p>
                                    <p><strong>Balance Amount:</strong> ₹{selectedOrder.balanceAmount.toFixed(2)}</p>
                                </div>
                            )}
                            <div className="form-group">
                                <label>Amount to Receive</label>
                                <input 
                                    type="number" 
                                    step="0.01"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    required
                                    placeholder="Enter amount"
                                    max={selectedOrder ? selectedOrder.balanceAmount : undefined}
                                />
                                {selectedOrder && (
                                    <small>Maximum: ₹{selectedOrder.balanceAmount.toFixed(2)}</small>
                                )}
                            </div>
                            <div className="pin-verification">
                                <p className="pin-message">
                                    To receive ₹<strong>{amount || '0'}</strong> from <strong>{customerData.name}</strong>, enter your secret pin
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
                                {loading ? 'Processing...' : 'Confirm Payment'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {showAddOrderModal && (
                <div className="modal-overlay" onClick={() => setShowAddOrderModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Add New Order</h3>
                            <button className="close-btn" onClick={() => setShowAddOrderModal(false)}>×</button>
                        </div>
                        <form onSubmit={submitOrder}>
                            <div className="form-group">
                                <label>Date *</label>
                                <input 
                                    type="date" 
                                    value={orderData.date}
                                    onChange={(e) => setOrderData({...orderData, date: e.target.value})}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Number of Bricks *</label>
                                <input 
                                    type="number" 
                                    value={orderData.numberOfBricks}
                                    onChange={(e) => setOrderData({...orderData, numberOfBricks: e.target.value})}
                                    required
                                    placeholder="Enter number of bricks"
                                    min="1"
                                />
                            </div>
                            <div className="form-group">
                                <label>Total Amount *</label>
                                <input 
                                    type="number" 
                                    step="0.01"
                                    value={orderData.totalAmount}
                                    onChange={(e) => setOrderData({...orderData, totalAmount: e.target.value})}
                                    required
                                    placeholder="Enter total amount"
                                    min="0"
                                />
                            </div>
                            <div className="form-group">
                                <label>Advance Paid</label>
                                <input 
                                    type="number" 
                                    step="0.01"
                                    value={orderData.advancePaid}
                                    onChange={(e) => setOrderData({...orderData, advancePaid: e.target.value})}
                                    placeholder="Enter advance paid (if any)"
                                    min="0"
                                    max={orderData.totalAmount}
                                />
                                <small>Balance will be: ₹{(parseFloat(orderData.totalAmount || 0) - parseFloat(orderData.advancePaid || 0)).toFixed(2)}</small>
                            </div>
                            <div className="pin-verification">
                                <p className="pin-message">
                                    To create order for <strong>{customerData.name}</strong>, enter your secret pin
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
                                {loading ? 'Creating...' : 'Create Order'}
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
                                {loading ? 'Deleting...' : 'Yes, Delete Customer'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showDeleteTransactionModal && selectedTransaction && (
                <div className="modal-overlay" onClick={() => { setShowDeleteTransactionModal(false); setDeleteTransactionPin(''); setError(''); }}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>⚠️ Delete Transaction</h3>
                            <button className="close-btn" onClick={() => { setShowDeleteTransactionModal(false); setDeleteTransactionPin(''); setError(''); }}>×</button>
                        </div>
                        <div style={{ padding: '20px 0' }}>
                            <p style={{ color: '#ef4444', fontSize: '16px', marginBottom: '15px', fontWeight: 'bold' }}>
                                Are you sure you want to delete this transaction?
                            </p>
                            <p style={{ color: '#94a3b8', marginBottom: '10px' }}>
                                <strong>Date:</strong> {new Date(selectedTransaction.createdAt).toLocaleString()}
                            </p>
                            <p style={{ color: '#94a3b8', marginBottom: '10px' }}>
                                <strong>Type:</strong> {selectedTransaction.type.toUpperCase()}
                            </p>
                            <p style={{ color: '#94a3b8', marginBottom: '10px' }}>
                                <strong>Amount:</strong> ₹{selectedTransaction.amount.toFixed(2)}
                            </p>
                            <p style={{ color: '#94a3b8', marginBottom: '15px' }}>
                                <strong>Description:</strong> {selectedTransaction.description}
                            </p>
                            <p style={{ color: '#fbbf24', fontSize: '14px', marginTop: '20px' }}>
                                ⚠️ This will reverse the transaction and adjust the customer's balance accordingly.
                            </p>
                        </div>
                        <div className="pin-verification">
                            <p className="pin-message">
                                To delete this transaction, enter your secret pin
                            </p>
                            <input 
                                type="password" 
                                value={deleteTransactionPin}
                                onChange={(e) => {
                                    const value = e.target.value.replace(/\D/g, '');
                                    setDeleteTransactionPin(value);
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
                                onClick={() => { setShowDeleteTransactionModal(false); setDeleteTransactionPin(''); setError(''); }}
                                disabled={loading}
                            >
                                Cancel
                            </button>
                            <button 
                                className="submit-btn" 
                                style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}
                                onClick={handleDeleteTransaction}
                                disabled={loading || !deleteTransactionPin}
                            >
                                {loading ? 'Deleting...' : 'Yes, Delete Transaction'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showEditOrderModal && orderToEdit && (
                <div className="modal-overlay" onClick={() => { setShowEditOrderModal(false); setEditOrderPin(''); setError(''); }}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Edit Order</h3>
                            <button className="close-btn" onClick={() => { setShowEditOrderModal(false); setEditOrderPin(''); setError(''); }}>×</button>
                        </div>
                        <form onSubmit={handleUpdateOrder}>
                            <div className="form-group">
                                <label>Date *</label>
                                <input 
                                    type="date" 
                                    value={editOrderData.date}
                                    onChange={(e) => setEditOrderData({...editOrderData, date: e.target.value})}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Number of Bricks *</label>
                                <input 
                                    type="number" 
                                    value={editOrderData.numberOfBricks}
                                    onChange={(e) => setEditOrderData({...editOrderData, numberOfBricks: e.target.value})}
                                    required
                                    placeholder="Enter number of bricks"
                                    min="1"
                                />
                            </div>
                            <div className="form-group">
                                <label>Total Amount *</label>
                                <input 
                                    type="number" 
                                    step="0.01"
                                    value={editOrderData.totalAmount}
                                    onChange={(e) => setEditOrderData({...editOrderData, totalAmount: e.target.value})}
                                    required
                                    placeholder="Enter total amount"
                                    min="0"
                                />
                            </div>
                            <div className="form-group">
                                <label>Advance Paid</label>
                                <input 
                                    type="number" 
                                    step="0.01"
                                    value={editOrderData.advancePaid}
                                    onChange={(e) => setEditOrderData({...editOrderData, advancePaid: e.target.value})}
                                    placeholder="Enter advance paid"
                                    min="0"
                                    max={editOrderData.totalAmount}
                                />
                                <small>Balance will be: ₹{(parseFloat(editOrderData.totalAmount || 0) - parseFloat(editOrderData.advancePaid || 0)).toFixed(2)}</small>
                            </div>
                            <div className="pin-verification">
                                <p className="pin-message">
                                    To update this order, enter your secret pin
                                </p>
                                <input 
                                    type="password" 
                                    value={editOrderPin}
                                    onChange={(e) => {
                                        const value = e.target.value.replace(/\D/g, '');
                                        setEditOrderPin(value);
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
                                {loading ? 'Updating...' : 'Update Order'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {showDeleteOrderModal && orderToDelete && (
                <div className="modal-overlay" onClick={() => { setShowDeleteOrderModal(false); setDeleteOrderPin(''); setError(''); }}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>⚠️ Delete Order</h3>
                            <button className="close-btn" onClick={() => { setShowDeleteOrderModal(false); setDeleteOrderPin(''); setError(''); }}>×</button>
                        </div>
                        <div style={{ padding: '20px 0' }}>
                            <p style={{ color: '#ef4444', fontSize: '16px', marginBottom: '15px', fontWeight: 'bold' }}>
                                Are you sure you want to delete this order?
                            </p>
                            <p style={{ color: '#94a3b8', marginBottom: '10px' }}>
                                <strong>Date:</strong> {new Date(orderToDelete.date).toLocaleDateString()}
                            </p>
                            <p style={{ color: '#94a3b8', marginBottom: '10px' }}>
                                <strong>Bricks:</strong> {orderToDelete.numberOfBricks}
                            </p>
                            <p style={{ color: '#94a3b8', marginBottom: '10px' }}>
                                <strong>Total Amount:</strong> ₹{orderToDelete.totalAmount.toFixed(2)}
                            </p>
                            <p style={{ color: '#94a3b8', marginBottom: '15px' }}>
                                <strong>Balance Amount:</strong> ₹{orderToDelete.balanceAmount.toFixed(2)}
                            </p>
                            <p style={{ color: '#fbbf24', fontSize: '14px', marginTop: '20px' }}>
                                ⚠️ This will reverse the order and adjust the customer's balance.
                            </p>
                        </div>
                        <div className="pin-verification">
                            <p className="pin-message">
                                To delete this order, enter your secret pin
                            </p>
                            <input 
                                type="password" 
                                value={deleteOrderPin}
                                onChange={(e) => {
                                    const value = e.target.value.replace(/\D/g, '');
                                    setDeleteOrderPin(value);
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
                                onClick={() => { setShowDeleteOrderModal(false); setDeleteOrderPin(''); setError(''); }}
                                disabled={loading}
                            >
                                Cancel
                            </button>
                            <button 
                                className="submit-btn" 
                                style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}
                                onClick={handleDeleteOrder}
                                disabled={loading || !deleteOrderPin}
                            >
                                {loading ? 'Deleting...' : 'Yes, Delete Order'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CustomerDetail;
