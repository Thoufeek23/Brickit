import React, { useState, useEffect } from 'react';
import api from '../../api';
import './Customers.css';
import CustomerDetail from './CustomerDetail';

const Customers = ({ user }) => {
    const [customers, setCustomers] = useState([]);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        address: '',
        phone: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchCustomers();
    }, []);

    const fetchCustomers = async () => {
        try {
            const res = await api.get('/api/customers');
            setCustomers(res.data);
        } catch (err) {
            console.error('Error fetching customers:', err);
            setError('Failed to load customers');
        }
    };

    const handleAddCustomer = async (e) => {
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
            const response = await api.post('/api/customers', formData);
            
            console.log('Customer added successfully:', response.data);
            setShowAddModal(false);
            setFormData({ name: '', address: '', phone: '' });
            fetchCustomers();
        } catch (err) {
            console.error('Error adding customer:', err);
            const errorMsg = err.response?.data?.msg || err.message || 'Failed to add customer';
            setError(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    if (selectedCustomer) {
        return (
            <CustomerDetail 
                customer={selectedCustomer} 
                onBack={() => {
                    setSelectedCustomer(null);
                    fetchCustomers();
                }}
                user={user}
            />
        );
    }

    return (
        <div className="customers-container">
            <div className="customers-header">
                <h2>Customers</h2>
                <button className="add-btn" onClick={() => setShowAddModal(true)}>
                    + Add Customer
                </button>
            </div>

            <div className="customers-grid">
                {customers.map((customer) => (
                    <div 
                        key={customer._id} 
                        className={`customer-card ${customer.balance > 0 ? 'negative' : 'positive'}`}
                        onClick={() => setSelectedCustomer(customer)}
                    >
                        <div className="customer-avatar">
                            {customer.name.charAt(0).toUpperCase()}
                        </div>
                        <h3>{customer.name}</h3>
                        <div className="customer-balance">
                            <span className="balance-label">Balance</span>
                            <span className="balance-amount">₹{customer.balance.toFixed(2)}</span>
                        </div>
                    </div>
                ))}
            </div>

            {showAddModal && (
                <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Add New Customer</h3>
                            <button className="close-btn" onClick={() => setShowAddModal(false)}>×</button>
                        </div>
                        <form onSubmit={handleAddCustomer}>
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
                            {error && <div className="error-message">{error}</div>}
                            <button type="submit" className="submit-btn" disabled={loading}>
                                {loading ? 'Adding...' : 'Add Customer'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Customers;
