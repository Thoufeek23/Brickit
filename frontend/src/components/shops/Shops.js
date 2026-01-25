import React, { useState, useEffect } from 'react';
import api from '../../api';
import './Shops.css';
import ShopDetail from './ShopDetail';

const Shops = ({ user }) => {
    const [shops, setShops] = useState([]);
    const [selectedShop, setSelectedShop] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        address: '',
        phone: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchShops();
    }, []);

    const fetchShops = async () => {
        try {
            const res = await api.get(`/api/shops`);
            setShops(res.data);
        } catch (err) {
            console.error('Error fetching shops:', err);
            setError('Failed to load shops');
        }
    };

    const handleAddShop = async (e) => {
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
            const response = await api.post(`/api/shops`, formData);
            
            console.log('Shop added successfully:', response.data);
            setShowAddModal(false);
            setFormData({ name: '', address: '', phone: '' });
            fetchShops();
        } catch (err) {
            console.error('Error adding shop:', err);
            const errorMsg = err.response?.data?.msg || err.message || 'Failed to add shop';
            setError(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    if (selectedShop) {
        return (
            <ShopDetail 
                shop={selectedShop} 
                onBack={() => {
                    setSelectedShop(null);
                    fetchShops();
                }}
                user={user}
            />
        );
    }

    return (
        <div className="shops-container">
            <div className="shops-header">
                <h2>Shops</h2>
                <button className="add-btn" onClick={() => setShowAddModal(true)}>
                    + Add Shop
                </button>
            </div>

            <div className="shops-grid">
                {shops.map((shop) => (
                    <div 
                        key={shop._id} 
                        className={`shop-card ${shop.balance > 0 ? 'positive' : 'negative'}`}
                        onClick={() => setSelectedShop(shop)}
                    >
                        <div className="shop-avatar">
                            {shop.name.charAt(0).toUpperCase()}
                        </div>
                        <h3>{shop.name}</h3>
                        <div className="shop-balance">
                            <span className="balance-label">Balance</span>
                            <span className="balance-amount">₹{shop.balance.toFixed(2)}</span>
                        </div>
                    </div>
                ))}
            </div>

            {showAddModal && (
                <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Add New Shop</h3>
                            <button className="close-btn" onClick={() => setShowAddModal(false)}>×</button>
                        </div>
                        <form onSubmit={handleAddShop}>
                            <div className="form-group">
                                <label>Name *</label>
                                <input 
                                    type="text" 
                                    value={formData.name}
                                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                                    placeholder="Enter shop name"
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
                                {loading ? 'Adding...' : 'Add Shop'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Shops;
