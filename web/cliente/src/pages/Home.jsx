import React from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCcw, Search } from 'lucide-react';

const Home = () => {
  const navigate = useNavigate();

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center', paddingTop: '3rem' }}>
      <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem', color: 'var(--color-primary)' }}>
        Centro de Devoluciones
      </h1>
      <p style={{ fontSize: '1.125rem', color: 'var(--color-text-muted)', marginBottom: '3rem' }}>
        Gestiona tus devoluciones de forma rápida y sencilla.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
        {/* Card: Registrar */}
        <div className="card glass" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', cursor: 'pointer', transition: 'transform var(--transition-fast)' }}
             onClick={() => navigate('/registro')}
             onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
             onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
        >
          <div style={{ backgroundColor: 'rgba(79, 70, 229, 0.1)', padding: '1.5rem', borderRadius: '50%', color: 'var(--color-primary)' }}>
            <RefreshCcw size={48} />
          </div>
          <h2>Registrar Devolución</h2>
          <p style={{ color: 'var(--color-text-muted)' }}>
            Inicia un nuevo proceso de devolución para los productos de tu factura.
          </p>
          <button className="btn btn-primary" style={{ marginTop: 'auto', width: '100%' }}>Comenzar</button>
        </div>

        {/* Card: Consultar */}
        <div className="card glass" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', cursor: 'pointer', transition: 'transform var(--transition-fast)' }}
             onClick={() => navigate('/estado')}
             onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
             onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
        >
          <div style={{ backgroundColor: 'rgba(14, 165, 233, 0.1)', padding: '1.5rem', borderRadius: '50%', color: 'var(--color-secondary)' }}>
            <Search size={48} />
          </div>
          <h2>Consultar Estado</h2>
          <p style={{ color: 'var(--color-text-muted)' }}>
            Revisa el estado de una solicitud de devolución usando tu número de seguimiento.
          </p>
          <button className="btn btn-outline" style={{ marginTop: 'auto', width: '100%', borderColor: 'var(--color-secondary)', color: 'var(--color-secondary)' }}>Consultar</button>
        </div>
      </div>
    </div>
  );
};

export default Home;
