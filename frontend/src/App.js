import './App.css';
import { useState, useEffect } from 'react';
import Register from './components/auth/Register';
import Login from './components/auth/Login';
import ForgotPassword from './components/auth/ForgotPassword';
import ChangeCredentials from './components/auth/ChangeCredentials';
import Home from './components/home/Home';
import CompanySelection from './components/companies/CompanySelection';
import SuperAdmin from './components/admin/SuperAdmin';

function App() {
  const [currentView, setCurrentView] = useState('login'); // 'login', 'register', 'forgot'
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  // Check if user is already logged in on component mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    if (token && storedUser) {
      setIsAuthenticated(true);
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const handleLogin = (userData) => {
    setIsAuthenticated(true);
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
    setUser(null);
    setCurrentView('login');
  };

  if (isAuthenticated) {
    // Check if first login credential change is required
    const isFirstLogin = localStorage.getItem('isFirstLogin') === 'true';
    const tempUsername = localStorage.getItem('tempUsername');
    
    if (isFirstLogin && tempUsername) {
      return (
        <ChangeCredentials 
          oldUsername={tempUsername}
          onSuccess={() => {
            localStorage.removeItem('isFirstLogin');
            localStorage.removeItem('tempUsername');
            // Refresh user data
            const updatedUser = JSON.parse(localStorage.getItem('user'));
            setUser(updatedUser);
            window.location.reload(); // Refresh to show correct view
          }}
        />
      );
    }
    
    // Super admin (Thoufeek23) gets special dashboard
    if (user.role === 'super_admin') {
      return <SuperAdmin user={user} onLogout={handleLogout} />;
    }
    
    // Users with approved status can access the main app
    if (user.approvalStatus === 'approved' && user.companyId) {
      return <Home user={user} onLogout={handleLogout} />;
    }
    
    // Pending users see company selection or waiting message
    if (user.approvalStatus === 'pending') {
      return <CompanySelection user={user} onLogout={handleLogout} />;
    }
    
    // Rejected users see error message
    if (user.approvalStatus === 'rejected') {
      return (
        <div className="App">
          <div style={{ padding: '40px', textAlign: 'center', color: '#c62828' }}>
            <h2>Access Denied</h2>
            <p>Your request to join a company has been rejected.</p>
            <button 
              onClick={handleLogout}
              style={{
                marginTop: '20px',
                padding: '12px 30px',
                background: '#4CAF50',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer'
              }}
            >
              Logout
            </button>
          </div>
        </div>
      );
    }
  }

  return (
    <div className="App">
      <header className="App-header">
        <h1 style={{ 
          fontSize: '48px', 
          marginBottom: '20px',
          background: 'linear-gradient(135deg, #61dafb, #20a5d6)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          fontWeight: 'bold'
        }}>
          Brickit
        </h1>
        {currentView !== 'forgot' && (
          <div style={{ marginBottom: '20px', display: 'flex', gap: '15px' }}>
            <button 
              onClick={() => setCurrentView('login')}
              style={{ 
                padding: '12px 30px',
                fontSize: '15px',
                fontWeight: '600',
                border: currentView === 'login' ? '2px solid #61dafb' : '2px solid rgba(255,255,255,0.1)',
                backgroundColor: currentView === 'login' ? 'rgba(97, 218, 251, 0.1)' : 'transparent',
                color: currentView === 'login' ? '#61dafb' : '#94a3b8',
                borderRadius: '12px',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
            >
              Login
            </button>
            <button 
              onClick={() => setCurrentView('register')}
              style={{ 
                padding: '12px 30px',
                fontSize: '15px',
                fontWeight: '600',
                border: currentView === 'register' ? '2px solid #61dafb' : '2px solid rgba(255,255,255,0.1)',
                backgroundColor: currentView === 'register' ? 'rgba(97, 218, 251, 0.1)' : 'transparent',
                color: currentView === 'register' ? '#61dafb' : '#94a3b8',
                borderRadius: '12px',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
            >
              Register
            </button>
          </div>
        )}
        {currentView === 'login' && <Login onForgotPassword={() => setCurrentView('forgot')} onLogin={handleLogin} />}
        {currentView === 'register' && <Register onRegister={handleLogin} />}
        {currentView === 'forgot' && <ForgotPassword onBackToLogin={() => setCurrentView('login')} />}
      </header>
    </div>
  );
}

export default App;
