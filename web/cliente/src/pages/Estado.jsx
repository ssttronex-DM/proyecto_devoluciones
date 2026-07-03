import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { app } from '@devoluciones/compartido/nucleo/firebase';
import { Search, Package, Clock, AlertCircle } from 'lucide-react';

const functions = getFunctions(app);

const Estado = () => {
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState('tracking'); // 'tracking' o 'nit'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resultados, setResultados] = useState(null);

  // Form states
  const [tracking, setTracking] = useState('');
  const [nit, setNit] = useState('');
  const [correo, setCorreo] = useState('');

  const executeSearch = async (trackingCode, tab = activeTab) => {
    setError('');
    setResultados(null);
    setLoading(true);

    try {
      const consultarDevolucionPublica = httpsCallable(functions, 'consultarDevolucionPublica');
      const payload = tab === 'tracking' 
        ? { numero_seguimiento: trackingCode }
        : { nit_cedula: nit, correo_responsable: correo };

      const result = await consultarDevolucionPublica(payload);
      
      if (result.data?.success && result.data?.devoluciones?.length > 0) {
        setResultados(result.data.devoluciones);
      } else {
        setError('No se encontraron devoluciones asociadas a los criterios ingresados.');
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error al buscar. Verifica tu conexión o intenta más tarde.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    executeSearch(tracking, activeTab);
  };

  useEffect(() => {
    const trackingCode = searchParams.get('tracking');
    if (trackingCode) {
      setActiveTab('tracking');
      setTracking(trackingCode);
      executeSearch(trackingCode, 'tracking');
    }
  }, [searchParams]);

  const renderStatusBadge = (status) => {
    let colorClass = 'var(--color-secondary)';
    let bgColor = 'rgba(51, 51, 51, 0.1)';
    
    if (status === 'PENDIENTE') { colorClass = 'var(--color-warning)'; bgColor = 'rgba(245, 158, 11, 0.1)'; }
    if (status === 'APROBADO' || status === 'COMPLETADO') { colorClass = 'var(--color-success)'; bgColor = 'rgba(16, 185, 129, 0.1)'; }
    if (status === 'RECHAZADO') { colorClass = 'var(--color-error)'; bgColor = 'rgba(229, 9, 20, 0.1)'; }

    return (
      <span style={{ backgroundColor: bgColor, color: colorClass, padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.875rem', fontWeight: 600 }}>
        {status}
      </span>
    );
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem', color: 'var(--color-primary)' }}>Consulta de Estado</h2>
      <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem' }}>Revisa el avance de tus solicitudes de devolución usando tu número de seguimiento o datos de contacto.</p>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '1rem', borderBottom: '2px solid var(--color-border)', marginBottom: '2rem' }}>
        <button 
          className="btn" 
          style={{ background: 'transparent', borderRadius: '0', borderBottom: activeTab === 'tracking' ? '2px solid var(--color-primary)' : '2px solid transparent', color: activeTab === 'tracking' ? 'var(--color-primary)' : 'var(--color-text-muted)', marginBottom: '-2px', paddingBottom: '1rem' }}
          onClick={() => { setActiveTab('tracking'); setResultados(null); setError(''); }}
        >
          Por Número de Seguimiento
        </button>
        <button 
          className="btn" 
          style={{ background: 'transparent', borderRadius: '0', borderBottom: activeTab === 'nit' ? '2px solid var(--color-primary)' : '2px solid transparent', color: activeTab === 'nit' ? 'var(--color-primary)' : 'var(--color-text-muted)', marginBottom: '-2px', paddingBottom: '1rem' }}
          onClick={() => { setActiveTab('nit'); setResultados(null); setError(''); }}
        >
          Por NIT y Correo
        </button>
      </div>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {activeTab === 'tracking' ? (
            <div className="form-group">
              <label className="form-label">Número de Seguimiento</label>
              <input type="text" className="form-input" placeholder="Ej: DEV-202606-1234" value={tracking} onChange={(e) => setTracking(e.target.value)} required />
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">NIT o Cédula</label>
                <input type="text" className="form-input" value={nit} onChange={(e) => setNit(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Correo del Responsable</label>
                <input type="email" className="form-input" value={correo} onChange={(e) => setCorreo(e.target.value)} required />
              </div>
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start', marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }} disabled={loading}>
            <Search size={18} /> {loading ? 'Buscando...' : 'Buscar Devolución'}
          </button>
        </form>
      </div>

      {error && (
        <div className="animate-fade-in" style={{ padding: '1rem', backgroundColor: 'rgba(229, 9, 20, 0.1)', color: 'var(--color-error)', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {resultados && (
        <div className="animate-fade-in">
          <h3 style={{ marginBottom: '1.5rem', color: 'var(--color-text-main)' }}>Resultados encontrados ({resultados.length})</h3>
          
          {resultados.map((dev) => (
            <div key={dev.id} className="card" style={{ marginBottom: '1.5rem', borderTop: '4px solid var(--color-primary)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem' }}>
                <div>
                  <h4 style={{ fontSize: '1.25rem', color: 'var(--color-text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Package size={20} color="var(--color-primary)" />
                    {dev.numero_seguimiento}
                  </h4>
                  <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>Empresa: {dev.cliente?.razonSocial}</p>
                </div>
                {renderStatusBadge(dev.estado_actual)}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                {/* Productos */}
                <div>
                  <h5 style={{ marginBottom: '1rem', color: 'var(--color-text-main)' }}>Productos Devueltos</h5>
                  <ul style={{ listStyle: 'none', padding: 0 }}>
                    {dev.productos?.map((prod, idx) => (
                      <li key={idx} style={{ marginBottom: '1rem', padding: '1rem', backgroundColor: 'var(--color-surface-hover)', borderRadius: 'var(--radius-sm)' }}>
                        <div style={{ fontWeight: 600, color: 'var(--color-text-main)' }}>Cod: {prod.codigo}</div>
                        <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>Causa: {prod.causa}</div>
                        <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', marginTop: '0.5rem', fontStyle: 'italic' }}>"{prod.descripcion}"</div>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Historial */}
                <div>
                  <h5 style={{ marginBottom: '1rem', color: 'var(--color-text-main)' }}>Historial de Cambios</h5>
                  {dev.historial && dev.historial.length > 0 ? (
                    <div style={{ position: 'relative', borderLeft: '2px solid var(--color-border)', marginLeft: '1rem', paddingLeft: '1.5rem' }}>
                      {dev.historial.map((evt, idx) => (
                        <div key={idx} style={{ position: 'relative', marginBottom: '1.5rem' }}>
                          <div style={{ position: 'absolute', left: '-1.85rem', top: '0.25rem', backgroundColor: 'var(--color-surface)', color: 'var(--color-primary)' }}>
                            <Clock size={16} />
                          </div>
                          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text-main)' }}>{evt.estado}</div>
                          {evt.fecha && <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{new Date(evt.fecha).toLocaleString()}</div>}
                          {evt.comentario && <div style={{ fontSize: '0.875rem', marginTop: '0.25rem', color: 'var(--color-text-muted)' }}>{evt.comentario}</div>}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>No hay eventos registrados aún.</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Estado;
