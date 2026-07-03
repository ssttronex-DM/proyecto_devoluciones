import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import Logo from './Logo';

const LayoutBase = ({ rightNav, customHeaderLeft, children }) => {
  return (
    <div className="min-h-screen flex flex-col" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header className="glass" style={{ padding: '1rem 2rem', position: 'sticky', top: 0, zIndex: 10 }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <Link to="/" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
              <Logo variant="rojo" height={32} />
            </Link>
            {customHeaderLeft}
          </div>

          <nav style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            {rightNav || <Link to="/" className="btn btn-outline" style={{ border: 'none' }}>Inicio</Link>}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ flex: 1, padding: '2rem 1rem', maxWidth: '1400px', margin: '0 auto', width: '100%' }}>
        <div className="animate-fade-in">
          {children || <Outlet />}
        </div>
      </main>

      {/* Footer */}
      <footer style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--color-text-muted)', borderTop: '1px solid var(--color-border, var(--color-border))', marginTop: 'auto', fontSize: '0.85rem' }}>
        <p>&copy; {new Date().getFullYear()} Portal de Devoluciones. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
};

export default LayoutBase;
