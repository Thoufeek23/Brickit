import React, { useState, useEffect } from 'react';
import api from '../../api';
import './CompanySelection.css';

const CompanySelection = ({ onCompanySelected, onLogout }) => {
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [requestSubmitted, setRequestSubmitted] = useState(false);

    useEffect(() => {
        fetchCompanies();
    }, []);

    const fetchCompanies = async () => {
        try {
            const res = await api.get('/api/companies');
            setCompanies(res.data);
        } catch (err) {
            console.error('Error fetching companies:', err);
            setError('Failed to load companies');
        }
    };

    const handleRequestJoin = async (companyId) => {
        setLoading(true);
        setError('');
        try {
            await api.post('/api/companies/request-join', { companyId });
            setRequestSubmitted(true);
        } catch (err) {
            console.error('Error requesting to join:', err);
            setError(err.response?.data?.msg || 'Failed to submit request');
        } finally {
            setLoading(false);
        }
    };

    if (requestSubmitted) {
        return (
            <div className="company-selection-container">
                <div className="logout-btn-container">
                    <button className="logout-btn" onClick={onLogout}>
                        Logout
                    </button>
                </div>
                <div className="waiting-message">
                    <div className="success-icon">✓</div>
                    <h2>Request Submitted Successfully</h2>
                    <p>Your request to join the company has been submitted.</p>
                    <p>Please wait for the company administrator to approve your request.</p>
                    <div className="waiting-animation">
                        <div className="dot"></div>
                        <div className="dot"></div>
                        <div className="dot"></div>
                    </div>
                    <button 
                        className="refresh-btn"
                        onClick={() => window.location.reload()}
                    >
                        Refresh Status
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="company-selection-container">
            <div className="logout-btn-container">
                <button className="logout-btn" onClick={onLogout}>
                    Logout
                </button>
            </div>
            <div className="company-selection-header">
                <h2>Select a Company to Join</h2>
                <p>Choose a company from the list below to submit a join request</p>
            </div>

            {error && <div className="error-message">{error}</div>}

            <div className="companies-grid">
                {companies.length === 0 ? (
                    <div className="no-companies">
                        <p>No companies available yet.</p>
                        <p>Please contact the administrator.</p>
                    </div>
                ) : (
                    companies.map((company) => (
                        <div key={company._id} className="company-card">
                            <div className="company-icon">
                                {company.name.charAt(0).toUpperCase()}
                            </div>
                            <h3>{company.name}</h3>
                            <p className="company-admin">
                                Admin: {company.adminUserId?.name || 'Not assigned'}
                            </p>
                            <p className="company-date">
                                Created: {new Date(company.createdAt).toLocaleDateString()}
                            </p>
                            <button
                                className="request-btn"
                                onClick={() => handleRequestJoin(company.companyId)}
                                disabled={loading}
                            >
                                {loading ? 'Submitting...' : 'Request to Join'}
                            </button>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default CompanySelection;
