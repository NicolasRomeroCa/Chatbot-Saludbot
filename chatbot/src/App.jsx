import Chat from './components/Chat';

function App() {
  const isMobile = window.innerWidth <= 480;

  return (
    <div
      style={{
        width: isMobile ? '100vw' : '420px',
        height: isMobile ? '100dvh' : '600px',
        background: '#fff',
        borderRadius: isMobile ? '0' : '16px',
        boxShadow: isMobile ? 'none' : '0 4px 24px rgba(0,0,0,0.10)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* Header */}
      <div
        style={{
          background: '#0F6E56',
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            background: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: '700',
            color: '#0F6E56',
            fontSize: '14px',
          }}
        >
          CB
        </div>
        <div>
          <div style={{ color: '#a8dfcc', fontSize: '12px' }}>
            Gestión de citas
          </div>
        </div>
        <div
          style={{
            marginLeft: 'auto',
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            background: '#5DCAA5',
          }}
        />
      </div>

      <Chat />
    </div>
  );
}

export default App;
