import React, { useState, useEffect } from 'react';
import api from '../../api';
import './Home.css';
import Employees from '../employees/Employees';
import Customers from '../customers/Customers';
import Vehicles from '../vehicles/Vehicles';
import Shops from '../shops/Shops';
import Orders from '../orders/Orders';

const Home = ({ user, onLogout }) => {
    const [activeMenu, setActiveMenu] = useState('Orders');
    const [analytics, setAnalytics] = useState(null);
    const [period, setPeriod] = useState('daily');
    const [loading, setLoading] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);

    // Role-based access control based on employee type
    const isManager = user?.employeeType === 'Manager';
    const isCompanyAdmin = user?.role === 'company_admin';
    const isRegularEmployee = user?.employeeType && user.employeeType !== 'Manager';

    // Define menu items based on user role
    const getMenuItems = () => {
        // Company admins and managers see everything except Revenue (only for managers)
        if (isCompanyAdmin) {
            return [
                { name: 'Orders', icon: '📦' },
                { name: 'Revenue', icon: '💰' },
                { name: 'Employees', icon: '👥' },
                { name: 'Customers', icon: '👤' },
                { name: 'Shop', icon: '🏪' },
                { name: 'Vehicle', icon: '🚗' }
            ];
        } else if (isManager) {
            return [
                { name: 'Orders', icon: '📦' },
                { name: 'Employees', icon: '👥' },
                { name: 'Customers', icon: '👤' },
                { name: 'Shop', icon: '🏪' },
                { name: 'Vehicle', icon: '🚗' }
            ];
        } else if (isRegularEmployee) {
            // Regular employees can only see their employee card and orders
            return [
                { name: 'My Orders', icon: '📦' },
                { name: 'My Profile', icon: '👤' }
            ];
        }
        
        // Default - should not happen
        return [
            { name: 'Orders', icon: '📦' }
        ];
    };

    const menuItems = getMenuItems();

    const fetchAnalytics = async () => {
        setLoading(true);
        try {
            const res = await api.get(`/api/analytics/revenue?period=${period}`);
            setAnalytics(res.data);
        } catch (err) {
            
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (activeMenu === 'Revenue') {
            fetchAnalytics();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [period, activeMenu]);

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 2
        }).format(amount);
    };

    return (
        <div className="home-container">
            <nav className="navbar">
                <div className="nav-content">
                    <div className="nav-left">
                        <button className="hamburger-btn" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="3" y1="12" x2="21" y2="12"></line>
                                <line x1="3" y1="6" x2="21" y2="6"></line>
                                <line x1="3" y1="18" x2="21" y2="18"></line>
                            </svg>
                        </button>
                        <h1 className="nav-logo">Brickit</h1>
                    </div>
                    <div className="nav-right">
                        <span className="user-greeting">Welcome, {user?.name || 'User'}!</span>
                        <button onClick={onLogout} className="logout-btn">
                            Logout
                        </button>
                    </div>
                </div>
            </nav>
            {isSidebarOpen && window.innerWidth <= 768 && (
                <div className="sidebar-overlay" onClick={() => setIsSidebarOpen(false)}></div>
            )}
            <div className="layout">
                <aside className={`sidebar ${isSidebarOpen ? 'open' : 'closed'}`}>
                    <div className="sidebar-menu">
                        {menuItems.map((item) => (
                            <button
                                key={item.name}
                                className={`menu-item ${activeMenu === item.name ? 'active' : ''}`}
                                onClick={() => {
                                    setActiveMenu(item.name);
                                    // Close sidebar on mobile when menu item is clicked
                                    if (window.innerWidth <= 768) {
                                        setIsSidebarOpen(false);
                                    }
                                }}
                            >
                                <span className="menu-icon">{item.icon}</span>
                                <span className="menu-text">{item.name}</span>
                            </button>
                        ))}
                    </div>
                </aside>
                <main className="main-content">
                    <div className="content-header">
                        <h2 className="page-title">{activeMenu}</h2>
                    </div>
                    <div className="content-body">
                        {activeMenu === 'Revenue' && (
                            <div className="dashboard-content">
                                <div className="dashboard-controls">
                                    <select 
                                        className="period-selector"
                                        value={period}
                                        onChange={(e) => setPeriod(e.target.value)}
                                    >
                                        <option value="daily">Daily</option>
                                        <option value="weekly">Weekly</option>
                                        <option value="monthly">Monthly</option>
                                        <option value="yearly">Yearly</option>
                                    </select>
                                </div>
                                
                                {loading ? (
                                    <div className="loading-state">
                                        <div className="spinner"></div>
                                        <p>Loading analytics...</p>
                                    </div>
                                ) : analytics ? (
                                    <div className="analytics-grid">
                                        <div className="analytics-card revenue">
                                            <div className="card-icon">💰</div>
                                            <h3>Revenue</h3>
                                            <p className="amount">{formatCurrency(analytics.revenue)}</p>
                                            <span className="card-label">Money Received</span>
                                        </div>
                                        <div className="analytics-card expenses">
                                            <div className="card-icon">💸</div>
                                            <h3>Expenses</h3>
                                            <p className="amount">{formatCurrency(analytics.expenses)}</p>
                                            <span className="card-label">Money Paid</span>
                                        </div>
                                        <div className="analytics-card salary">
                                            <div className="card-icon">👔</div>
                                            <h3>Salary Expenses</h3>
                                            <p className="amount">{formatCurrency(analytics.salaryExpenses)}</p>
                                            <span className="card-label">Employee Salaries</span>
                                        </div>
                                        <div className={`analytics-card profit ${analytics.netProfit >= 0 ? 'positive' : 'negative'}`}>
                                            <div className="card-icon">📈</div>
                                            <h3>Net Profit</h3>
                                            <p className="amount">{formatCurrency(analytics.netProfit)}</p>
                                            <span className="card-label">
                                                {analytics.netProfit >= 0 ? 'Profit' : 'Loss'}
                                            </span>
                                        </div>
                                        <div className="analytics-card transactions">
                                            <div className="card-icon">📊</div>
                                            <h3>Transactions</h3>
                                            <p className="amount">{analytics.totalTransactions}</p>
                                            <span className="card-label">Total Count</span>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="empty-state">
                                        <div className="empty-icon">📊</div>
                                        <h3>No Data Available</h3>
                                        <p>Start adding transactions to see analytics</p>
                                    </div>
                                )}
                            </div>
                        )}
                        {activeMenu === 'Employees' && (
                            <Employees user={user} />
                        )}
                        {activeMenu === 'My Profile' && (
                            <Employees user={user} showOnlyMyProfile={true} />
                        )}
                        {activeMenu === 'Customers' && (
                            <Customers user={user} />
                        )}
                        {activeMenu === 'Orders' && (
                            <Orders user={user} />
                        )}
                        {activeMenu === 'My Orders' && (
                            <Orders user={user} showOnlyMyOrders={true} />
                        )}
                        {activeMenu === 'Shop' && (
                            <Shops user={user} />
                        )}
                        {activeMenu === 'Vehicle' && (
                            <Vehicles user={user} />
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
};

export default Home;
