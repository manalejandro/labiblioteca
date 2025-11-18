import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    // Filtrar errores de epub.js
    const msg = error?.message || error?.toString() || '';
    if (msg.includes('getComputedStyle') || 
        msg.includes('resizeCheck') ||
        (msg.includes('width') && msg.includes('null'))) {
      // No actualizar el estado para estos errores
      return null;
    }
    
    // Para otros errores, mostrar UI de error
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    const msg = error?.message || error?.toString() || '';
    
    // Silenciar errores de epub.js
    if (msg.includes('getComputedStyle') || 
        msg.includes('resizeCheck') ||
        (msg.includes('width') && msg.includes('null'))) {
      return;
    }
    
    console.error('Error capturado por ErrorBoundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          padding: '2rem',
          textAlign: 'center'
        }}>
          <h1>Algo salió mal</h1>
          <p>Ocurrió un error inesperado. Por favor, recarga la página.</p>
          <button 
            onClick={() => window.location.reload()}
            style={{
              marginTop: '1rem',
              padding: '0.75rem 1.5rem',
              background: '#667eea',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '1rem'
            }}
          >
            Recargar página
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
