import React, { useState, useEffect, useCallback } from 'react';
import api from '../../api';
import './Orders.css';

const Orders = ({ user, showOnlyMyOrders = false }) => {
    const [orders, setOrders] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [showScheduleModal, setShowScheduleModal] = useState(false);
    const [showCloseModal, setShowCloseModal] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [pin, setPin] = useState('');
    
    const [scheduleData, setScheduleData] = useState({
        driver: '',
        assistingWorkers: [],
        scheduledDate: new Date().toISOString().split('T')[0],
        scheduledTime: ''
    });
    
    const [closeData, setCloseData] = useState({
        travelExpenses: '0',
        paymentReceived: '0',
        paymentComment: ''
    });

    const fetchOrders = useCallback(async () => {
        try {
            const res = await api.get(`/api/orders`);
            let fetchedOrders = res.data;
            
            // Filter orders for regular employees - only show orders assigned to them
            if (showOnlyMyOrders && user.employeeId) {
                fetchedOrders = fetchedOrders.filter(order => {
                    const driverId = order.driver?._id || order.driver;
                    const assistingWorkerIds = order.assistingWorkers?.map(w => w._id || w) || [];
                    return driverId === user.employeeId || assistingWorkerIds.includes(user.employeeId);
                });
            }
            
            setOrders(fetchedOrders);
        } catch (err) {
            setError('Failed to load orders');
        }
    }, [showOnlyMyOrders, user.employeeId]);

    const fetchEmployees = useCallback(async () => {
        try {
            const res = await api.get(`/api/employees`);
            setEmployees(res.data);
        } catch (err) {
            
        }
    }, []);

    useEffect(() => {
        fetchOrders();
        fetchEmployees();
    }, [fetchOrders, fetchEmployees]);

    const handleCardClick = (order) => {
        setSelectedOrder(order);
        setError('');
        setPin('');
        
        const now = new Date();
        const scheduledDateTime = order.scheduledDate && order.scheduledTime
            ? new Date(`${order.scheduledDate.split('T')[0]}T${order.scheduledTime}`)
            : null;
        
        const isScheduleTimePassed = scheduledDateTime && now > scheduledDateTime;
        
        if (order.status === 'closed') {
            // Already closed, just show details
            return;
        } else if (isScheduleTimePassed) {
            // Time passed, show close modal
            setCloseData({
                travelExpenses: order.travelExpenses?.toString() || '0',
                paymentReceived: order.paymentReceived?.toString() || '0',
                paymentComment: order.paymentComment || ''
            });
            setShowCloseModal(true);
        } else {
            // Before schedule time, show schedule modal
            setScheduleData({
                driver: order.driver?._id || '',
                assistingWorkers: order.assistingWorkers?.map(w => w._id) || [],
                scheduledDate: order.scheduledDate ? order.scheduledDate.split('T')[0] : new Date().toISOString().split('T')[0],
                scheduledTime: order.scheduledTime || ''
            });
            setShowScheduleModal(true);
        }
    };

    const handleScheduleOrder = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await api.put(
                `/api/orders/${selectedOrder._id}/schedule`,
                {
                    ...scheduleData,
                    username: user.username,
                    secretPin: pin
                }
            );
            
            setShowScheduleModal(false);
            setPin('');
            fetchOrders();
        } catch (err) {
            setError(err.response?.data?.msg || 'Failed to schedule order');
        } finally {
            setLoading(false);
        }
    };

    const handleCloseOrder = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await api.put(
                `/api/orders/${selectedOrder._id}/close`,
                {
                    ...closeData,
                    username: user.username,
                    secretPin: pin
                }
            );
            
            setShowCloseModal(false);
            setPin('');
            fetchOrders();
        } catch (err) {
            setError(err.response?.data?.msg || 'Failed to close order');
        } finally {
            setLoading(false);
        }
    };

    const toggleAssistingWorker = (workerId) => {
        setScheduleData(prev => {
            const workers = [...prev.assistingWorkers];
            const index = workers.indexOf(workerId);
            if (index > -1) {
                workers.splice(index, 1);
            } else {
                workers.push(workerId);
            }
            return { ...prev, assistingWorkers: workers };
        });
    };

    const getOrderStatusClass = (order) => {
        if (order.status === 'closed') return 'closed';
        if (order.status === 'scheduled') {
            const now = new Date();
            const scheduledDateTime = new Date(`${order.scheduledDate.split('T')[0]}T${order.scheduledTime}`);
            return now > scheduledDateTime ? 'ready-to-close' : 'scheduled';
        }
        return 'pending';
    };

    const getOrderStatusText = (order) => {
        if (order.status === 'closed') return 'Delivery Complete';
        if (order.status === 'scheduled') {
            const now = new Date();
            const scheduledDateTime = new Date(`${order.scheduledDate.split('T')[0]}T${order.scheduledTime}`);
            return now > scheduledDateTime ? 'Ready to Close' : 'Scheduled';
        }
        return 'Pending';
    };

    return (
        <div className="orders-container">
            <div className="orders-header">
                <h2>Orders</h2>
            </div>

            <div className="orders-grid">
                {orders.map((order) => (
                    <div 
                        key={order._id} 
                        className={`order-card ${getOrderStatusClass(order)}`}
                        onClick={() => handleCardClick(order)}
                    >
                        <div className="order-status-badge">
                            {getOrderStatusText(order)}
                        </div>
                        
                        <div className="order-customer">
                            <div className="customer-avatar">
                                {order.customerId?.name?.charAt(0).toUpperCase()}
                            </div>
                            <div className="customer-info">
                                <h3>{order.customerId?.name}</h3>
                                <p>{order.customerId?.phone}</p>
                            </div>
                        </div>
                        
                        <div className="order-details-grid">
                            <div className="order-detail">
                                <span className="detail-label">Order Date</span>
                                <span className="detail-value">{new Date(order.date).toLocaleDateString()}</span>
                            </div>
                            <div className="order-detail">
                                <span className="detail-label">Bricks</span>
                                <span className="detail-value">{order.numberOfBricks}</span>
                            </div>
                            <div className="order-detail">
                                <span className="detail-label">Amount</span>
                                <span className="detail-value">₹{order.totalAmount.toFixed(2)}</span>
                            </div>
                            <div className="order-detail">
                                <span className="detail-label">Balance</span>
                                <span className="detail-value">₹{order.balanceAmount.toFixed(2)}</span>
                            </div>
                        </div>
                        
                        {order.scheduledDate && (
                            <div className="order-schedule-info">
                                <p><strong>📅 Scheduled:</strong> {new Date(order.scheduledDate).toLocaleDateString()} at {order.scheduledTime}</p>
                                {order.driver && <p><strong>🚗 Driver:</strong> {order.driver.name}</p>}
                                {order.assistingWorkers?.length > 0 && (
                                    <p><strong>👷 Workers:</strong> {order.assistingWorkers.map(w => w.name).join(', ')}</p>
                                )}
                            </div>
                        )}
                        
                        {order.status === 'closed' && (
                            <div className="order-closed-info">
                                <p><strong>💰 Travel Expenses:</strong> ₹{order.travelExpenses?.toFixed(2)}</p>
                                {order.paymentReceived > 0 && (
                                    <p><strong>💵 Payment Received:</strong> ₹{order.paymentReceived.toFixed(2)}</p>
                                )}
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {showScheduleModal && selectedOrder && (
                <div className="modal-overlay" onClick={() => setShowScheduleModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Schedule Order</h3>
                            <button className="close-btn" onClick={() => setShowScheduleModal(false)}>×</button>
                        </div>
                        
                        <div className="order-info-summary">
                            <p><strong>Customer:</strong> {selectedOrder.customerId?.name}</p>
                            <p><strong>Bricks:</strong> {selectedOrder.numberOfBricks}</p>
                            <p><strong>Order Date:</strong> {new Date(selectedOrder.date).toLocaleDateString()}</p>
                        </div>
                        
                        <form onSubmit={handleScheduleOrder}>
                            <div className="form-group">
                                <label>Driver (Optional)</label>
                                <select 
                                    value={scheduleData.driver}
                                    onChange={(e) => setScheduleData({...scheduleData, driver: e.target.value})}
                                >
                                    <option value="">Select Driver</option>
                                    {employees.map(emp => (
                                        <option key={emp._id} value={emp._id}>{emp.name}</option>
                                    ))}
                                </select>
                            </div>
                            
                            <div className="form-group">
                                <label>Assisting Workers (Select multiple)</label>
                                <div className="workers-grid">
                                    {employees.map(emp => (
                                        <label key={emp._id} className="worker-checkbox">
                                            <input 
                                                type="checkbox"
                                                checked={scheduleData.assistingWorkers.includes(emp._id)}
                                                onChange={() => toggleAssistingWorker(emp._id)}
                                            />
                                            <span>{emp.name}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                            
                            <div className="form-group">
                                <label>Scheduled Date *</label>
                                <input 
                                    type="date" 
                                    value={scheduleData.scheduledDate}
                                    onChange={(e) => setScheduleData({...scheduleData, scheduledDate: e.target.value})}
                                    required
                                />
                            </div>
                            
                            <div className="form-group">
                                <label>Scheduled Time *</label>
                                <input 
                                    type="time" 
                                    value={scheduleData.scheduledTime}
                                    onChange={(e) => setScheduleData({...scheduleData, scheduledTime: e.target.value})}
                                    required
                                />
                            </div>
                            
                            <div className="pin-verification">
                                <p className="pin-message">
                                    To schedule this order, enter your secret pin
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
                            
                            <button type="submit" className="submit-btn schedule-btn" disabled={loading}>
                                {loading ? 'Scheduling...' : '📅 Schedule Order'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {showCloseModal && selectedOrder && (
                <div className="modal-overlay" onClick={() => setShowCloseModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Delivery compltete</h3>
                            <button className="close-btn" onClick={() => setShowCloseModal(false)}>×</button>
                        </div>
                        
                        <div className="order-info-summary">
                            <p><strong>Customer:</strong> {selectedOrder.customerId?.name}</p>
                            <p><strong>Bricks:</strong> {selectedOrder.numberOfBricks}</p>
                            <p><strong>Total Amount:</strong> ₹{selectedOrder.totalAmount.toFixed(2)}</p>
                            <p><strong>Balance Due:</strong> ₹{selectedOrder.balanceAmount.toFixed(2)}</p>
                        </div>
                        
                        <form onSubmit={handleCloseOrder}>
                            <div className="form-group">
                                <label>Travel Expenses</label>
                                <input 
                                    type="number" 
                                    step="0.01"
                                    value={closeData.travelExpenses}
                                    onChange={(e) => setCloseData({...closeData, travelExpenses: e.target.value})}
                                    placeholder="Enter travel expenses"
                                    min="0"
                                />
                            </div>
                            
                            <div className="form-group">
                                <label>Payment Received from Customer (Optional)</label>
                                <input 
                                    type="number" 
                                    step="0.01"
                                    value={closeData.paymentReceived}
                                    onChange={(e) => setCloseData({...closeData, paymentReceived: e.target.value})}
                                    placeholder="Enter payment received"
                                    min="0"
                                    max={selectedOrder.balanceAmount}
                                />
                                <small>Maximum: ₹{selectedOrder.balanceAmount.toFixed(2)}</small>
                            </div>
                            
                            <div className="form-group">
                                <label>Payment Comment</label>
                                <textarea 
                                    value={closeData.paymentComment}
                                    onChange={(e) => setCloseData({...closeData, paymentComment: e.target.value})}
                                    placeholder="Add a comment about the payment (optional)"
                                    rows="3"
                                />
                            </div>
                            
                            <div className="pin-verification">
                                <p className="pin-message">
                                    To close this order, enter your secret pin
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
                            
                            <button type="submit" className="submit-btn close-btn" disabled={loading}>
                                {loading ? 'Closing...' : '✓ Close Order'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Orders;
