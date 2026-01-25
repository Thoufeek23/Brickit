import React, { useState } from 'react';
import api from '../../api';
import './ChangeCredentials.css';

const ChangeCredentials = ({ oldUsername, onSuccess }) => {
    const [formData, setFormData] = useState({
        oldPassword: '',
        oldPin: '',
        newUsername: '',
        newPassword: '',
        confirmPassword: '',
        newPin: '',
        confirmPin: ''
    });
    const [showPassword, setShowPassword] = useState({
        oldPassword: false,
        oldPin: false,
        newPassword: false,
        confirmPassword: false,
        newPin: false,
        confirmPin: false
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const togglePasswordVisibility = (field) => {
        setShowPassword({
            ...showPassword,
            [field]: !showPassword[field]
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        // Validation
        if (formData.newPassword !== formData.confirmPassword) {
            setError('New passwords do not match');
            return;
        }

        if (formData.newPin !== formData.confirmPin) {
            setError('New PINs do not match');
            return;
        }

        if (formData.newPassword.length < 6) {
            setError('Password must be at least 6 characters long');
            return;
        }

        if (formData.newPin.length < 4) {
            setError('PIN must be at least 4 characters long');
            return;
        }

        setLoading(true);

        try {
            const response = await api.post('/api/auth/change-credentials', {
                oldUsername,
                oldPassword: formData.oldPassword,
                oldPin: formData.oldPin,
                newUsername: formData.newUsername,
                newPassword: formData.newPassword,
                newPin: formData.newPin
            });

            // Store new token
            localStorage.setItem('token', response.data.token);
            
            // Store updated user info
            localStorage.setItem('user', JSON.stringify(response.data.user));

            alert('Credentials changed successfully! You can now use your new credentials to log in.');
            onSuccess();
        } catch (err) {
            setError(err.response?.data?.msg || 'Failed to change credentials');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="change-credentials-container">
            <div className="change-credentials-card">
                <div className="card-header">
                    <h2>Change Your Credentials</h2>
                    <p className="info-text">
                        This is your first login. For security reasons, please change your temporary credentials.
                    </p>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="section">
                        <h3>Current Temporary Credentials</h3>
                        <div className="form-group">
                            <label>Current Password *</label>
                            <div className="password-input-wrapper">
                                <input
                                    type={showPassword.oldPassword ? "text" : "password"}
                                    name="oldPassword"
                                    value={formData.oldPassword}
                                    onChange={handleChange}
                                    placeholder="Enter your temporary password"
                                    required
                                />
                                <button
                                    type="button"
                                    className="eye-icon"
                                    onClick={() => togglePasswordVisibility('oldPassword')}
                                >
                                    {showPassword.oldPassword ? '👁️' : '👁️‍🗨️'}
                                </button>
                            </div>
                        </div>
                        <div className="form-group">
                            <label>Current Secret PIN *</label>
                            <div className="password-input-wrapper">
                                <input
                                    type={showPassword.oldPin ? "text" : "password"}
                                    name="oldPin"
                                    value={formData.oldPin}
                                    onChange={handleChange}
                                    placeholder="Enter your temporary PIN"
                                    required
                                />
                                <button
                                    type="button"
                                    className="eye-icon"
                                    onClick={() => togglePasswordVisibility('oldPin')}
                                >
                                    {showPassword.oldPin ? '👁️' : '👁️‍🗨️'}
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="section">
                        <h3>New Credentials</h3>
                        <div className="form-group">
                            <label>New Username *</label>
                            <input
                                type="text"
                                name="newUsername"
                                value={formData.newUsername}
                                onChange={handleChange}
                                placeholder="Choose a new username"
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>New Password *</label>
                            <div className="password-input-wrapper">
                                <input
                                    type={showPassword.newPassword ? "text" : "password"}
                                    name="newPassword"
                                    value={formData.newPassword}
                                    onChange={handleChange}
                                    placeholder="Choose a new password (min 6 characters)"
                                    required
                                />
                                <button
                                    type="button"
                                    className="eye-icon"
                                    onClick={() => togglePasswordVisibility('newPassword')}
                                >
                                    {showPassword.newPassword ? '👁️' : '👁️‍🗨️'}
                                </button>
                            </div>
                        </div>
                        <div className="form-group">
                            <label>Confirm New Password *</label>
                            <div className="password-input-wrapper">
                                <input
                                    type={showPassword.confirmPassword ? "text" : "password"}
                                    name="confirmPassword"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    placeholder="Re-enter your new password"
                                    required
                                />
                                <button
                                    type="button"
                                    className="eye-icon"
                                    onClick={() => togglePasswordVisibility('confirmPassword')}
                                >
                                    {showPassword.confirmPassword ? '👁️' : '👁️‍🗨️'}
                                </button>
                            </div>
                        </div>
                        <div className="form-group">
                            <label>New Secret PIN *</label>
                            <div className="password-input-wrapper">
                                <input
                                    type={showPassword.newPin ? "text" : "password"}
                                    name="newPin"
                                    value={formData.newPin}
                                    onChange={handleChange}
                                    placeholder="Choose a new PIN (min 4 characters)"
                                    required
                                />
                                <button
                                    type="button"
                                    className="eye-icon"
                                    onClick={() => togglePasswordVisibility('newPin')}
                                >
                                    {showPassword.newPin ? '👁️' : '👁️‍🗨️'}
                                </button>
                            </div>
                        </div>
                        <div className="form-group">
                            <label>Confirm New PIN *</label>
                            <div className="password-input-wrapper">
                                <input
                                    type={showPassword.confirmPin ? "text" : "password"}
                                    name="confirmPin"
                                    value={formData.confirmPin}
                                    onChange={handleChange}
                                    placeholder="Re-enter your new PIN"
                                    required
                                />
                                <button
                                    type="button"
                                    className="eye-icon"
                                    onClick={() => togglePasswordVisibility('confirmPin')}
                                >
                                    {showPassword.confirmPin ? '👁️' : '👁️‍🗨️'}
                                </button>
                            </div>
                        </div>
                    </div>

                    {error && <div className="error-message">{error}</div>}

                    <button type="submit" className="submit-btn" disabled={loading}>
                        {loading ? 'Changing...' : 'Change Credentials'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ChangeCredentials;
