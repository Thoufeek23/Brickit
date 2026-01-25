import React, { useState } from 'react';
import axios from 'axios';
import API_URL from '../../config';
import './Login.css';

const Login = ({ onForgotPassword, onLogin }) => {
    const [formData, setFormData] = useState({
        username: '', 
        password: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        
        // Validate password length
        if (formData.password.length <= 6) {
            setError('Password must be more than 6 characters');
            return;
        }
        
        setLoading(true);
        try {
            const res = await axios.post(`${API_URL}/api/auth/login`, formData);
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('user', JSON.stringify(res.data.user));
            
            // Check if first login is required
            if (res.data.isFirstLogin) {
                localStorage.setItem('isFirstLogin', 'true');
                localStorage.setItem('tempUsername', formData.username);
            }
            
            onLogin(res.data.user);
        } catch (err) {
            const errorMsg = err.response?.data?.msg || err.message || 'Login failed. Please make sure the backend is running.';
            setError(errorMsg);
            console.error('Login error:', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-container">
            <div className="login-card">
                <div className="login-header">
                    <h2>Welcome Back</h2>
                    <p>Login to your account</p>
                </div>
                <form onSubmit={handleSubmit} className="login-form">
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
                        <label htmlFor="password">Password</label>
                        <div className="password-input-wrapper">
                            <input 
                                id="password"
                                type={showPassword ? "text" : "password"}
                                placeholder="Enter your password" 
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
                    {error && <div className="error-message">{error}</div>}
                    <button type="submit" className="submit-btn" disabled={loading}>
                        {loading ? 'Logging in...' : 'Login'}
                    </button>
                    <button 
                        type="button" 
                        onClick={onForgotPassword}
                        className="forgot-password-link"
                    >
                        Forgot Password?
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Login;
