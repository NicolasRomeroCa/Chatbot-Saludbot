import { useState } from 'react';
import { loginAdmin } from './services/api';
import Dashboard from './components/Dashboard';

function App() {
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [token, setToken] = useState(sessionStorage.getItem('admin_token'));

  async function handleLogin() {
    if (!usuario || !password) return;
    setCargando(true);
    setError('');
    try {
      const data = await loginAdmin(usuario, password);
      if (data.ok) {
        sessionStorage.setItem('admin_token', data.token);
        setToken(data.token);
      } else {
        setError(data.mensaje);
      }
    } catch {
      setError('Error de conexión con el servidor');
    }
    setCargando(false);
  }

  function cerrarSesion() {
    sessionStorage.removeItem('admin_token');
    setToken(null);
  }

  if (token) return <Dashboard token={token} onCerrar={cerrarSesion} />;

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#f0f4f2',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Segoe UI', sans-serif",
      }}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: '16px',
          padding: '40px',
          width: '100%',
          maxWidth: '380px',
          boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
        }}
      >
        <div style={{ marginBottom: '32px' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              background: '#0F6E56',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px',
            }}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#fff"
              strokeWidth="2"
            >
              <path d="M9 12h6M12 9v6M12 2a10 10 0 100 20A10 10 0 0012 2z" />
            </svg>
          </div>
          <h1
            style={{
              fontSize: '22px',
              fontWeight: '700',
              color: '#1a1a1a',
              margin: '0 0 4px',
            }}
          >
            SaludBot Admin
          </h1>
          <p style={{ fontSize: '14px', color: '#666', margin: 0 }}>
            Panel de gestión de citas
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label
              style={{
                fontSize: '13px',
                fontWeight: '500',
                color: '#444',
                display: 'block',
                marginBottom: '6px',
              }}
            >
              Usuario
            </label>
            <input
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
              placeholder="admin"
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1px solid #d1d9d5',
                fontSize: '14px',
                outline: 'none',
                boxSizing: 'border-box',
                background: '#f8faf9',
              }}
            />
          </div>
          <div>
            <label
              style={{
                fontSize: '13px',
                fontWeight: '500',
                color: '#444',
                display: 'block',
                marginBottom: '6px',
              }}
            >
              Contraseña
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
              placeholder="••••••••"
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1px solid #d1d9d5',
                fontSize: '14px',
                outline: 'none',
                boxSizing: 'border-box',
                background: '#f8faf9',
              }}
            />
          </div>

          {error && (
            <p style={{ fontSize: '13px', color: '#993C1D', margin: 0 }}>
              ⚠️ {error}
            </p>
          )}

          <button
            onClick={handleLogin}
            disabled={cargando}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '10px',
              background: cargando ? '#ccc' : '#0F6E56',
              border: 'none',
              color: '#fff',
              fontSize: '14px',
              fontWeight: '600',
              cursor: cargando ? 'default' : 'pointer',
              marginTop: '4px',
            }}
          >
            {cargando ? 'Ingresando...' : 'Ingresar'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;
