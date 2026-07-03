import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle, Copy, Home } from 'lucide-react';

const Success = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const trackingId = location.state?.trackingId;

  if (!trackingId) {
    return (
      <div style={{ textAlign: 'center', marginTop: '4rem' }}>
        <h2>Acceso inválido.</h2>
        <button className="btn btn-primary" onClick={() => navigate('/')}>Volver al Inicio</button>
      </div>
    );
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(trackingId);
    alert('Número de seguimiento copiado al portapapeles.');
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '600px', margin: '4rem auto 0', textAlign: 'center' }}>
      <CheckCircle size={80} color="var(--color-success)" style={{ margin: '0 auto 1.5rem' }} />
      <h2 style={{ fontSize: '2.5rem', color: 'var(--color-text-main)', marginBottom: '1rem' }}>¡Solicitud Registrada!</h2>
      <p style={{ fontSize: '1.125rem', color: 'var(--color-text-muted)', marginBottom: '2rem' }}>
        Tu solicitud de devolución ha sido registrada exitosamente. Hemos enviado una confirmación a tu correo electrónico.
      </p>

      <div className="card" style={{ backgroundColor: 'var(--color-surface-hover)', border: '2px dashed var(--color-border)', marginBottom: '2.5rem' }}>
        <p style={{ color: 'var(--color-text-muted)', marginBottom: '0.5rem', fontWeight: 500 }}>Tu Número de Seguimiento es:</p>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--color-primary)', letterSpacing: '1px' }}>{trackingId}</span>
          <button onClick={copyToClipboard} style={{ background: 'transparent', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }} title="Copiar al portapapeles">
            <Copy size={24} />
          </button>
        </div>
      </div>

      <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem' }}>
        Guarda este número para poder consultar el estado de tu devolución en el portal público.
      </p>

      <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
        <button className="btn btn-outline" onClick={() => navigate('/estado')}>Consultar Estado</button>
        <button className="btn btn-primary" onClick={() => navigate('/')} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Home size={18} /> Volver al Inicio
        </button>
      </div>
    </div>
  );
};

export default Success;
