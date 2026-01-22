import React, { useState } from 'react';
import './Home.css';
import Employees from '../employees/Employees';
import Customers from '../customers/Customers';
import Vehicles from '../vehicles/Vehicles';
import Shops from '../shops/Shops';

const Home = ({ user, onLogout }) => {
    const [activeMenu, setActiveMenu] = useState('Dashboard');

    const menuItems = [
        { name: 'Dashboard', icon: '🏠' },
        { name: 'Employees', icon: '👥' },
        { name: 'Customers', icon: '👤' },
        { name: 'Shop', icon: '🏪' },
        { name: 'Vehicle', icon: '🚗' }
    ];

    return (
        <div className="home-container">
            <nav className="navbar">
                <div className="nav-content">
                    <h1 className="nav-logo">Brickit</h1>
                    <div className="nav-right">
                        <span className="user-greeting">Welcome, {user?.name || 'User'}!</span>
                        <button onClick={onLogout} className="logout-btn">
                            Logout
                        </button>
                    </div>
                </div>
            </nav>
            <div className="layout">
                <aside className="sidebar">
                    <div className="sidebar-menu">
                        {menuItems.map((item) => (
                            <button
                                key={item.name}
                                className={`menu-item ${activeMenu === item.name ? 'active' : ''}`}
                                onClick={() => setActiveMenu(item.name)}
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
                        {activeMenu === 'Dashboard' && (
                            <div className="content-grid">
                                <div className="card">
                                    <div className="card-icon">📊</div>
                                    <h3>Analytics</h3>
                                    <p>View your analytics and statistics</p>
                                </div>
                                <div className="card">
                                    <div className="card-icon">🎯</div>
                                    <h3>Projects</h3>
                                    <p>Manage your ongoing projects</p>
                                </div>
                                <div className="card">
                                    <div className="card-icon">⚙️</div>
                                    <h3>Settings</h3>
                                    <p>Customize your preferences</p>
                                </div>
                                <div className="card">
                                    <div className="card-icon">📈</div>
                                    <h3>Reports</h3>
                                    <p>Generate detailed reports</p>
                                </div>
                            </div>
                        )}
                        {activeMenu === 'Employees' && (
                            <Employees user={user} />
                        )}
                        {activeMenu === 'Customers' && (
                            <Customers user={user} />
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
