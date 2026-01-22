import './App.css';
import { useState, useEffect } from 'react';
import Register from './components/auth/Register';
import Login from './components/auth/Login';
import ForgotPassword from './components/auth/ForgotPassword';
import Home from './components/home/Home';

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
    return <Home user={user} onLogout={handleLogout} />;
  }

  return (
    <div className="App">
      <header className="App-header">
        <h1 style={{ 
          fontSize: '48px', 
          marginBottom: '10px',
          background: 'linear-gradient(135deg, #61dafb, #20a5d6)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          fontWeight: 'bold'
        }}>
          Brickit
        </h1>
        {currentView !== 'forgot' && (
          <div style={{ marginBottom: '30px', display: 'flex', gap: '15px' }}>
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
