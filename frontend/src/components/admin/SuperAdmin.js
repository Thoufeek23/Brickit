import React, { useState, useEffect } from 'react';
import api from '../../api';
import './SuperAdmin.css';

const SuperAdmin = ({ user, onLogout }) => {
    const [companies, setCompanies] = useState([]);
    const [selectedCompany, setSelectedCompany] = useState(null);
    const [employees, setEmployees] = useState([]);
    const [showAddCompanyModal, setShowAddCompanyModal] = useState(false);
    const [showEditCompanyModal, setShowEditCompanyModal] = useState(false);
    const [editingCompany, setEditingCompany] = useState(null);
    const [companyForm, setCompanyForm] = useState({
        name: '',
        adminUsername: '',
        adminPassword: '',
        adminPin: '',
        adminName: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState('companies'); // 'companies' or 'employees'

    useEffect(() => {
        fetchCompanies();
    }, []);

    const fetchCompanies = async () => {
        try {
            const res = await api.get('/api/companies/all-details');
            setCompanies(res.data);
        } catch (err) {
            console.error('Error fetching companies:', err);
            setError('Failed to load companies');
        }
    };

    const fetchCompanyEmployees = async (companyId) => {
        try {
            const res = await api.get(`/api/companies/${companyId}/employees`);
            setEmployees(res.data);
        } catch (err) {
            console.error('Error fetching employees:', err);
            setError('Failed to load employees');
        }
    };

    const handleAddCompany = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await api.post('/api/companies', companyForm);
            setShowAddCompanyModal(false);
            setCompanyForm({ name: '', adminUsername: '', adminPassword: '', adminPin: '', adminName: '' });
            fetchCompanies();
        } catch (err) {
            console.error('Error adding company:', err);
            setError(err.response?.data?.msg || 'Failed to add company');
        } finally {
            setLoading(false);
        }
    };

    const handleMakeAdmin = async (userId, companyId) => {
        if (!window.confirm('Are you sure you want to make this user a company admin?')) {
            return;
        }

        setLoading(true);
        setError('');
        try {
            await api.post('/api/companies/make-admin', { userId, companyId });
            alert('User promoted to company admin successfully');
            fetchCompanyEmployees(companyId);
            fetchCompanies();
        } catch (err) {
            console.error('Error making admin:', err);
            setError(err.response?.data?.msg || 'Failed to promote user');
        } finally {
            setLoading(false);
        }
    };

    const handleViewEmployees = (company) => {
        setSelectedCompany(company);
        fetchCompanyEmployees(company.companyId);
        setActiveTab('employees');
    };

    const handleEditCompany = (company) => {
        setEditingCompany(company);
        setCompanyForm({
            name: company.name,
            adminUsername: company.adminUserId?.username || ''
        });
        setShowEditCompanyModal(true);
        setError('');
    };

    const handleUpdateCompany = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await api.put(`/api/companies/${editingCompany._id}`, companyForm);
            setShowEditCompanyModal(false);
            setEditingCompany(null);
            setCompanyForm({ name: '', adminUsername: '' });
            fetchCompanies();
        } catch (err) {
            console.error('Error updating company:', err);
            setError(err.response?.data?.msg || 'Failed to update company');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteCompany = async (company) => {
        console.log('Deleting company:', company);
        console.log('Company ID:', company._id);
        
        if (!window.confirm(`Are you sure you want to delete "${company.name}"? All users in this company will be set to pending status.`)) {
            return;
        }

        setLoading(true);
        setError('');
        try {
            await api.delete(`/api/companies/${company._id}`);
            alert('Company deleted successfully');
            fetchCompanies();
        } catch (err) {
            console.error('Error deleting company:', err);
            console.error('Error response:', err.response);
            setError(err.response?.data?.msg || 'Failed to delete company');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="super-admin-container">
            <div className="super-admin-header">
                <div className="header-content">
                    <div>
                        <h1>Super Admin Dashboard</h1>
                        <p>Welcome, {user.name}</p>
                    </div>
                    <button className="logout-btn" onClick={onLogout}>
                        Logout
                    </button>
                </div>
            </div>

            <div className="admin-tabs">
                <button 
                    className={`tab ${activeTab === 'companies' ? 'active' : ''}`}
                    onClick={() => setActiveTab('companies')}
                >
                    Companies
                </button>
                <button 
                    className={`tab ${activeTab === 'employees' ? 'active' : ''}`}
                    onClick={() => setActiveTab('employees')}
                    disabled={!selectedCompany}
                >
                    {selectedCompany ? `${selectedCompany.name} Employees` : 'Select Company'}
                </button>
            </div>

            {error && <div className="error-message">{error}</div>}

            {activeTab === 'companies' && (
                <div className="companies-section">
                    <div className="section-header">
                        <h2>All Companies</h2>
                        <button 
                            className="add-btn"
                            onClick={() => setShowAddCompanyModal(true)}
                        >
                            + Add Company
                        </button>
                    </div>

                    <div className="companies-table">
                        <table>
                            <thead>
                                <tr>
                                    <th>Company Name</th>
                                    <th>Admin</th>
                                    <th>Company ID</th>
                                    <th>Created</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {companies.map((company) => (
                                    <tr key={company._id}>
                                        <td className="company-name">{company.name}</td>
                                        <td>{company.adminUserId?.name || 'Not assigned'}</td>
                                        <td className="company-id">{company.companyId}</td>
                                        <td>{new Date(company.createdAt).toLocaleDateString()}</td>
                                        <td>
                                            <span className={`status ${company.isActive ? 'active' : 'inactive'}`}>
                                                {company.isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td>
                                            <button 
                                                className="view-btn"
                                                onClick={() => handleViewEmployees(company)}
                                            >
                                                View Employees
                                            </button>
                                            <button 
                                                className="edit-btn"
                                                onClick={() => handleEditCompany(company)}
                                            >
                                                Edit
                                            </button>
                                            <button 
                                                className="delete-btn"
                                                onClick={() => handleDeleteCompany(company)}
                                                disabled={loading}
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === 'employees' && selectedCompany && (
                <div className="employees-section">
                    <div className="section-header">
                        <h2>{selectedCompany.name} - Employees</h2>
                        <button 
                            className="back-btn"
                            onClick={() => setActiveTab('companies')}
                        >
                            ← Back to Companies
                        </button>
                    </div>

                    <div className="employees-table">
                        <table>
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Username</th>
                                    <th>Role</th>
                                    <th>Status</th>
                                    <th>Joined</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {employees.map((employee) => (
                                    <tr key={employee._id}>
                                        <td>{employee.name}</td>
                                        <td>{employee.username}</td>
                                        <td>
                                            <span className={`role ${employee.role}`}>
                                                {employee.role === 'company_admin' ? 'Admin' : 'User'}
                                            </span>
                                        </td>
                                        <td>
                                            <span className={`status ${employee.approvalStatus}`}>
                                                {employee.approvalStatus}
                                            </span>
                                        </td>
                                        <td>{new Date(employee.createdAt).toLocaleDateString()}</td>
                                        <td>
                                            {employee.role !== 'company_admin' && (
                                                <button
                                                    className="make-admin-btn"
                                                    onClick={() => handleMakeAdmin(employee._id, selectedCompany.companyId)}
                                                    disabled={loading}
                                                >
                                                    Make Admin
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {showAddCompanyModal && (
                <div className="modal-overlay" onClick={() => setShowAddCompanyModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Add New Company</h3>
                            <button className="close-btn" onClick={() => setShowAddCompanyModal(false)}>×</button>
                        </div>
                        <form onSubmit={handleAddCompany}>
                            <div className="form-group">
                                <label>Company Name *</label>
                                <input 
                                    type="text" 
                                    value={companyForm.name}
                                    onChange={(e) => setCompanyForm({...companyForm, name: e.target.value})}
                                    placeholder="Enter company name"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Admin Name *</label>
                                <input 
                                    type="text" 
                                    value={companyForm.adminName}
                                    onChange={(e) => setCompanyForm({...companyForm, adminName: e.target.value})}
                                    placeholder="Enter admin's full name"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Admin Username (Temporary) *</label>
                                <input 
                                    type="text" 
                                    value={companyForm.adminUsername}
                                    onChange={(e) => setCompanyForm({...companyForm, adminUsername: e.target.value})}
                                    placeholder="Enter temporary username"
                                    required
                                />
                                <small>This is a temporary username. Admin will change it on first login.</small>
                            </div>
                            <div className="form-group">
                                <label>Admin Password (Temporary) *</label>
                                <input 
                                    type="password" 
                                    value={companyForm.adminPassword}
                                    onChange={(e) => setCompanyForm({...companyForm, adminPassword: e.target.value})}
                                    placeholder="Enter temporary password"
                                    required
                                />
                                <small>This is a temporary password. Admin will change it on first login.</small>
                            </div>
                            <div className="form-group">
                                <label>Admin Secret PIN (Temporary) *</label>
                                <input 
                                    type="password" 
                                    value={companyForm.adminPin}
                                    onChange={(e) => setCompanyForm({...companyForm, adminPin: e.target.value})}
                                    placeholder="Enter temporary secret PIN"
                                    required
                                />
                                <small>This is a temporary PIN. Admin will change it on first login.</small>
                            </div>
                            {error && <div className="error-message">{error}</div>}
                            <button type="submit" className="submit-btn" disabled={loading}>
                                {loading ? 'Adding...' : 'Add Company'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {showEditCompanyModal && (
                <div className="modal-overlay" onClick={() => setShowEditCompanyModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Edit Company</h3>
                            <button className="close-btn" onClick={() => setShowEditCompanyModal(false)}>×</button>
                        </div>
                        <form onSubmit={handleUpdateCompany}>
                            <div className="form-group">
                                <label>Company Name *</label>
                                <input 
                                    type="text" 
                                    value={companyForm.name}
                                    onChange={(e) => setCompanyForm({...companyForm, name: e.target.value})}
                                    placeholder="Enter company name"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Admin Username *</label>
                                <input 
                                    type="text" 
                                    value={companyForm.adminUsername}
                                    onChange={(e) => setCompanyForm({...companyForm, adminUsername: e.target.value})}
                                    placeholder="Enter username of the admin"
                                    required
                                />
                                <small>This user must already be registered in the system</small>
                            </div>
                            {error && <div className="error-message">{error}</div>}
                            <button type="submit" className="submit-btn" disabled={loading}>
                                {loading ? 'Updating...' : 'Update Company'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SuperAdmin;
