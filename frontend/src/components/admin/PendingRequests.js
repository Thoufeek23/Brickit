import React, { useState, useEffect } from 'react';
import api from '../../api';
import './PendingRequests.css';

const PendingRequests = ({ user }) => {
    const [pendingUsers, setPendingUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchPendingRequests();
    }, []);

    const fetchPendingRequests = async () => {
        try {
            const res = await api.get('/api/companies/pending-requests');
            setPendingUsers(res.data);
        } catch (err) {
            console.error('Error fetching pending requests:', err);
            setError('Failed to load pending requests');
        }
    };

    const handleApproveReject = async (userId, action) => {
        setLoading(true);
        setError('');
        try {
            await api.post('/api/companies/approve-user', { userId, action });
            fetchPendingRequests();
        } catch (err) {
            console.error('Error processing request:', err);
            setError(err.response?.data?.msg || 'Failed to process request');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="pending-requests-container">
            <div className="pending-header">
                <h2>Pending Join Requests</h2>
                <span className="pending-count">{pendingUsers.length} pending</span>
            </div>

            {error && <div className="error-message">{error}</div>}

            {pendingUsers.length === 0 ? (
                <div className="no-requests">
                    <p>No pending requests at the moment</p>
                </div>
            ) : (
                <div className="requests-list">
                    {pendingUsers.map((user) => (
                        <div key={user._id} className="request-card">
                            <div className="request-info">
                                <div className="user-avatar">
                                    {user.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="user-details">
                                    <h3>{user.name}</h3>
                                    <p className="username">@{user.username}</p>
                                    <p className="request-date">
                                        Requested: {new Date(user.createdAt).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>
                            <div className="request-actions">
                                <button
                                    className="approve-btn"
                                    onClick={() => handleApproveReject(user._id, 'approve')}
                                    disabled={loading}
                                >
                                    ✓ Approve
                                </button>
                                <button
                                    className="reject-btn"
                                    onClick={() => handleApproveReject(user._id, 'reject')}
                                    disabled={loading}
                                >
                                    ✗ Reject
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default PendingRequests;
