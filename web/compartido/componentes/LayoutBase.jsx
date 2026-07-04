import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import Logo from './Logo';

const capitalizeRole = (rol) => {
  if (!rol) return 'Usuario';
  return rol.charAt(0).toUpperCase() + rol.slice(1).toLowerCase();
};

const LayoutBase = ({ rightNav, customHeaderLeft, usuario, children }) => {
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
            {usuario && (
              <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 600, display: 'block', color: 'var(--color-text-main)', lineHeight: '1.2' }}>
                  {capitalizeRole(usuario.profile?.rol || usuario.rol)}
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', display: 'block', marginTop: '0.2rem' }}>
                  {usuario.profile?.email || usuario.email}
                </span>
              </div>
            )}
            {usuario && rightNav && <div style={{ width: '1px', height: '30px', backgroundColor: 'var(--color-border)' }}></div>}
            {rightNav || (!usuario && <Link to="/" className="btn btn-outline" style={{ border: 'none' }}>Inicio</Link>)}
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
