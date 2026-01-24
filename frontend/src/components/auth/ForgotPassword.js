import React, { useState } from 'react';
import axios from 'axios';
import API_URL from '../../config';
import './ForgotPassword.css';

const ForgotPassword = ({ onBackToLogin }) => {
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
        username: '',
        secretPin: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (step === 2) {
            if (formData.newPassword !== formData.confirmPassword) {
                setError('Passwords do not match');
                return;
            }
            if (formData.newPassword.length < 6) {
                setError('Password must be at least 6 characters');
                return;
            }
        }

        setLoading(true);
        try {
            if (step === 1) {
                // Verify username and secret pin first
                await axios.post(`${API_URL}/api/auth/verify-pin`, {
                    username: formData.username,
                    secretPin: formData.secretPin
                });
                setStep(2);
            } else {
                // Reset password
                await axios.post(`${API_URL}/api/auth/reset-password`, {
                    username: formData.username,
                    secretPin: formData.secretPin,
                    newPassword: formData.newPassword
                });
                setSuccess(true);
                setTimeout(() => {
                    onBackToLogin();
                }, 2000);
            }
        } catch (err) {
            const errorMsg = err.response?.data?.msg || err.message || 'An error occurred. Please make sure the backend is running.';
            setError(errorMsg);
            console.error('Forgot password error:', err);
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className="forgot-password-container">
                <div className="forgot-password-card">
                    <div className="success-message">
                        <div className="success-icon">✓</div>
                        <h2>Password Reset Successfully!</h2>
                        <p>Redirecting to login...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="forgot-password-container">
            <div className="forgot-password-card">
                <div className="forgot-password-header">
                    <h2>Reset Password</h2>
                    <p>{step === 1 ? 'Enter your account details' : 'Create a new password'}</p>
                </div>
                <form onSubmit={handleSubmit} className="forgot-password-form">
                    {step === 1 ? (
                        <>
                            <div className="input-group">
                                <label htmlFor="username">Username</label>
                                <input 
                                    id="username"
                                    type="text" 
                                    placeholder="Enter your username" 
                                    value={formData.username}
                                    onChange={e => setFormData({...formData, username: e.target.value})}
                                    required
                                    className="input-field"
                                />
                            </div>
                            <div className="input-group">
                                <label htmlFor="secretPin">Secret Pin</label>
                                <input 
                                    id="secretPin"
                                    type="password" 
                                    placeholder="Enter your secret pin" 
                                    value={formData.secretPin}
                                    onChange={e => setFormData({...formData, secretPin: e.target.value})}
                                    required
                                    className="input-field"
                                />
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="input-group">
                                <label htmlFor="newPassword">New Password</label>
                                <input 
                                    id="newPassword"
                                    type="password" 
                                    placeholder="Enter new password" 
                                    value={formData.newPassword}
                                    onChange={e => setFormData({...formData, newPassword: e.target.value})}
                                    required
                                    className="input-field"
                                />
                            </div>
                            <div className="input-group">
                                <label htmlFor="confirmPassword">Confirm Password</label>
                                <input 
                                    id="confirmPassword"
                                    type="password" 
                                    placeholder="Confirm new password" 
                                    value={formData.confirmPassword}
                                    onChange={e => setFormData({...formData, confirmPassword: e.target.value})}
                                    required
                                    className="input-field"
                                />
                            </div>
                        </>
                    )}
                    {error && <div className="error-message">{error}</div>}
                    <button type="submit" className="submit-btn" disabled={loading}>
                        {loading ? 'Processing...' : step === 1 ? 'Continue' : 'Reset Password'}
                    </button>
                    <button 
                        type="button" 
                        onClick={onBackToLogin} 
                        className="back-btn"
                    >
                        Back to Login
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ForgotPassword;
