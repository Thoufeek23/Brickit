import React, { useState } from 'react';
import axios from 'axios';
import API_URL from '../../config';
import './Register.css';

const Register = ({ onRegister }) => {
    const [formData, setFormData] = useState({
        name: '', 
        username: '', 
        password: '', 
        secretPin: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showPin, setShowPin] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        
        // Validate password length
        if (formData.password.length <= 6) {
            setError('Password must be more than 6 characters');
            return;
        }
        
        // Validate PIN is exactly 4 digits
        if (formData.secretPin.length !== 4) {
            setError('PIN must be exactly 4 digits');
            return;
        }
        
        setLoading(true);
        try {
            const res = await axios.post(`${API_URL}/api/auth/register`, formData);
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('user', JSON.stringify(res.data.user));
            onRegister(res.data.user);
            setFormData({ name: '', username: '', password: '', secretPin: '' });
        } catch (err) {
            const errorMsg = err.response?.data?.msg || err.message || 'Registration failed. Please make sure the backend is running.';
            setError(errorMsg);
            console.error('Registration error:', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="register-container">
            <div className="register-card">
                <div className="register-header">
                    <h2>Create Account</h2>
                    <p>Sign up to get started</p>
                </div>
                <form onSubmit={handleSubmit} className="register-form">
                    <div className="input-group">
                        <label htmlFor="name">Full Name</label>
                        <input 
                            id="name"
                            type="text" 
                            placeholder="Enter your full name" 
                            value={formData.name}
                            onChange={e => setFormData({...formData, name: e.target.value})}
                            required
                            className="input-field"
                        />
                    </div>
                    <div className="input-group">
                        <label htmlFor="username">Username</label>
                        <input 
                            id="username"
                            type="text" 
                            placeholder="Choose a username" 
                            value={formData.username}
                            onChange={e => setFormData({...formData, username: e.target.value})}
                            required
                            className="input-field"
                        />
                    </div>
                    <div className="input-group">
                        <label htmlFor="password">Password</label>
                        <div className="password-input-wrapper">
                            <input 
                                id="password"
                                type={showPassword ? "text" : "password"}
                                placeholder="Create a password" 
                                value={formData.password}
                                onChange={e => setFormData({...formData, password: e.target.value})}
                                required
                                className="input-field"
                            />
                            <button
                                type="button"
                                className="password-toggle-btn"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label="Toggle password visibility"
                            >
                                {showPassword ? '👁️' : '👁️‍🗨️'}
                            </button>
                        </div>
                    </div>
                    <div className="input-group">
                        <label htmlFor="secretPin">Secret Pin</label>
                        <div className="password-input-wrapper">
                            <input 
                                id="secretPin"
                                type={showPin ? "text" : "password"}
                                placeholder="Create a secret pin" 
                                value={formData.secretPin}
                                onChange={e => {
                                    const value = e.target.value.replace(/\D/g, '');
                                    setFormData({...formData, secretPin: value});
                                }}
                                inputMode="numeric"
                                pattern="[0-9]*"
                                required
                                className="input-field"
                            />
                            <button
                                type="button"
                                className="password-toggle-btn"
                                onClick={() => setShowPin(!showPin)}
                                aria-label="Toggle pin visibility"
                            >
                                {showPin ? '👁️' : '👁️‍🗨️'}
                            </button>
                        </div>
                    </div>
                    {error && <div className="error-message">{error}</div>}
                    <button type="submit" className="submit-btn" disabled={loading}>
                        {loading ? 'Creating Account...' : 'Register'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Register;