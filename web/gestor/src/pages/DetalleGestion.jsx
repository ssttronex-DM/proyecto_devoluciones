import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, onSnapshot, updateDoc, arrayUnion } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import LayoutBase from '@devoluciones/compartido/componentes/LayoutBase';
import { db, storage } from '@devoluciones/compartido/nucleo/firebase';
import { useAuth } from '../auth/AuthProvider';
import { 
  ArrowLeft, User, Mail, Phone, FileText, CheckCircle2, 
  AlertTriangle, Clock, Lock, ShieldCheck, Sparkles, 
  ExternalLink, Eye, AlertCircle, Save, Maximize2, 
  X, Briefcase, FileSignature, Check, Package
} from 'lucide-react';
import { getNombreGrupo } from '@devoluciones/compartido/nucleo/constantes';

const ESTADOS = [
  { value: 'PENDIENTE', label: 'PENDIENTE' },
  { value: 'EN_REVISION', label: 'EN REVISIÓN' },
  { value: 'APROBADA', label: 'APROBADA' },
  { value: 'RECHAZADA', label: 'RECHAZADA' }
];

const DetalleGestion = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  // Auth & Profile states
  const { currentUser, userRole, loading: authLoading } = useAuth();
  const user = currentUser ? { ...currentUser, profile: { rol: userRole, nombre: currentUser.displayName, email: currentUser.email } } : null;
  
  // Data states
  const [devolucion, setDevolucion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hasInitialized, setHasInitialized] = useState(false);

  // Form states
  const [comentariosGestor, setComentariosGestor] = useState('');
  const [informeDiagnostico, setInformeDiagnostico] = useState('');
  const [nuevoEstado, setNuevoEstado] = useState('');
  const [comentarioActualizacion, setComentarioActualizacion] = useState('');

  // UX states
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [lightboxImage, setLightboxImage] = useState(null);
  const [downloadUrls, setDownloadUrls] = useState({});

  // 1. Cargar Devolución en Tiempo Real (onSnapshot / Reactividad)
  useEffect(() => {
    if (authLoading || !user || !id) return;

    setLoading(true);
    const docRef = doc(db, 'devoluciones', id);

    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setDevolucion({ id: docSnap.id, ...data });
        
        // Initialize form fields only once on initial fetch
        if (!hasInitialized) {
          setComentariosGestor(data.comentarios_gestor || '');
          setInformeDiagnostico(data.informe_diagnostico || '');
          setNuevoEstado(data.estado_actual || 'PENDIENTE');
          setHasInitialized(true);
        }
      } else {
        setError('La solicitud de devolución no fue encontrada.');
      }
      setLoading(false);
    }, (err) => {
      console.error("Error al escuchar devolución:", err);
      setError('Error al conectar con Firestore para sincronizar datos en tiempo real.');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [authLoading, user, id, hasInitialized]);

  // 3. Listener para tecla ESC para cerrar el Lightbox de fotos
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setLightboxImage(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // 3.5 Fetch download URLs para rutas relativas
  useEffect(() => {
    if (!devolucion) return;
    const fetchUrls = async () => {
      const urlsToFetch = [];
      if (devolucion.factura_url && !devolucion.factura_url.startsWith('http')) {
        urlsToFetch.push(devolucion.factura_url);
      }
      if (devolucion.productos) {
        devolucion.productos.forEach(p => {
          if (p.fotos) {
            p.fotos.forEach(f => {
              if (typeof f === 'string' && !f.startsWith('http')) {
                urlsToFetch.push(f);
              }
            });
          }
        });
      }

      for (const path of urlsToFetch) {
        if (!downloadUrls[path]) {
          try {
            const url = await getDownloadURL(ref(storage, path));
            setDownloadUrls(prev => ({ ...prev, [path]: url }));
          } catch (e) {
            console.error('Error fetching download URL for', path, e);
          }
        }
      }
    };
    fetchUrls();
  }, [devolucion, downloadUrls]);

  // 4. Guardar cambios en Firestore con validaciones (CA2)
  const handleSave = async (e) => {
    e.preventDefault();
    setValidationError('');
    setSaveSuccess(false);

    if (!devolucion) return;

    const stateChanged = nuevoEstado !== devolucion.estado_actual;

    // Validación obligatoria de comentario de transición si el estado cambió
    if (stateChanged && comentarioActualizacion.trim() === '') {
      setValidationError('Debe ingresar un comentario público de actualización para justificar la transición de estado.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSaving(true);

    try {
      const docRef = doc(db, 'devoluciones', id);
      const updatePayload = {
        comentarios_gestor: comentariosGestor.trim(),
        informe_diagnostico: informeDiagnostico.trim(),
      };

      if (stateChanged) {
        const gestorName = user?.profile?.nombre || user?.email || 'Gestor Operativo';
        const historyEntry = {
          fecha: new Date().toISOString(),
          estado: nuevoEstado,
          comentario: comentarioActualizacion.trim(),
          comentario_publico: comentarioActualizacion.trim(),
          actualizado_por: gestorName
        };

        updatePayload.estado_actual = nuevoEstado;
        updatePayload.historial = arrayUnion(historyEntry);
      }

      await updateDoc(docRef, updatePayload);
      
      setSaveSuccess(true);
      setComentarioActualizacion('');
      
      setTimeout(() => {
        setSaveSuccess(false);
      }, 4000);

    } catch (err) {
      console.error("Error al actualizar devolución:", err);
      setValidationError('Ocurrió un error al guardar los cambios en Firestore. Intente de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  // Helper para pintar badges de estado
  const getStatusColor = (status) => {
    if (status === 'PENDIENTE') return { color: 'var(--color-warning)', bg: 'rgba(245, 158, 11, 0.1)' };
    if (status === 'EN_REVISION') return { color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.1)' };
    if (status === 'APROBADA' || status === 'APROBADO' || status === 'COMPLETADO') return { color: 'var(--color-success)', bg: 'rgba(16, 185, 129, 0.1)' };
    if (status === 'RECHAZADA' || status === 'RECHAZADO') return { color: 'var(--color-error)', bg: 'rgba(229, 9, 20, 0.1)' };
    return { color: '#6b7280', bg: 'rgba(107, 114, 128, 0.1)' };
  };

  // Pantalla de carga
  if (authLoading || (loading && !devolucion)) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--color-bg-base)', color: 'var(--color-text-main)' }}>
        <div style={{ textAlign: 'center' }}>
          <Clock className="animate-spin" size={40} style={{ color: 'var(--color-primary)', margin: '0 auto 1rem', animation: 'spin 1.5s linear infinite' }} />
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>Cargando expediente de la devolución...</p>
        </div>
      </div>
    );
  }

  // Pantalla de error
  if (error || !devolucion) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--color-bg-base)', color: 'var(--color-text-main)', padding: '2rem' }}>
        <div style={{ textAlign: 'center', maxWidth: '500px', padding: '2.5rem', backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '16px' }}>
          <ShieldAlert size={48} style={{ color: 'var(--color-primary)', margin: '0 auto 1.5rem' }} />
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem' }}>Caso no encontrado</h2>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem', fontSize: '0.9rem' }}>{error || 'No pudimos acceder a los detalles de esta solicitud de devolución.'}</p>
          <button onClick={() => navigate('/dashboard')} className="btn btn-primary" style={{ width: '100%' }}>
            <ArrowLeft size={16} /> Volver a la Bandeja
          </button>
        </div>
      </div>
    );
  }

  const { color: statusColor, bg: statusBg } = getStatusColor(devolucion.estado_actual);

  return (
    <LayoutBase 
      usuario={user}
      customHeaderLeft={
        <button 
          onClick={() => navigate('/dashboard')} 
          className="btn" 
          style={{ 
            backgroundColor: 'var(--color-surface)', 
            border: '1px solid var(--color-border)', 
            color: 'var(--color-text-main)', 
            padding: '0.5rem 1rem', 
            fontSize: '0.85rem',
            cursor: 'pointer'
          }}
          onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.03)'}
          onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'var(--color-surface)'}
        >
          <ArrowLeft size={16} /> Volver a la Bandeja
        </button>
      }
      rightNav={
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '0.5rem', backgroundColor: 'rgba(229, 9, 20, 0.1)', color: 'var(--color-primary)', borderRadius: '10px' }}>
            <ShieldCheck size={20} />
          </div>
          <div>
            <span style={{ fontSize: '1rem', fontWeight: 700, display: 'block', color: 'var(--color-text-main)' }}>Auditoría de Casos</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Ref: {devolucion.numero_seguimiento}</span>
          </div>
          <div style={{ width: '1px', height: '30px', backgroundColor: 'var(--color-border)', margin: '0 0.5rem' }}></div>
          <span style={{ 
            color: statusColor, 
            backgroundColor: statusBg, 
            padding: '0.4rem 1rem', 
            borderRadius: '9999px', 
            fontSize: '0.8rem', 
            fontWeight: 700,
            border: `1px solid ${statusColor}40`,
            letterSpacing: '0.05em'
          }}>
            ESTADO: {devolucion.estado_actual}
          </span>
        </div>
      }
    >
        
        {/* Banner de Mensajes (Éxito o Validación) */}
        {saveSuccess && (
          <div className="animate-fade-in" style={{ 
            backgroundColor: 'rgba(16, 185, 129, 0.1)', 
            border: '1px solid rgba(16, 185, 129, 0.3)', 
            padding: '1.25rem', 
            borderRadius: '12px', 
            color: 'var(--color-success)', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.75rem', 
            marginBottom: '2rem' 
          }}>
            <CheckCircle2 size={24} style={{ flexShrink: 0 }} />
            <div>
              <strong style={{ color: 'var(--color-text-main)', display: 'block', fontSize: '0.95rem' }}>Expediente Actualizado Exitosamente</strong>
              <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Los cambios operativos y el historial de transiciones se guardaron en Firestore. El portal cliente ya muestra el nuevo estado.</span>
            </div>
          </div>
        )}

        {validationError && (
          <div className="animate-fade-in" style={{ 
            backgroundColor: 'rgba(229, 9, 20, 0.1)', 
            border: '1px solid rgba(229, 9, 20, 0.3)', 
            padding: '1.25rem', 
            borderRadius: '12px', 
            color: 'var(--color-error)', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.75rem', 
            marginBottom: '2rem' 
          }}>
            <AlertCircle size={24} style={{ flexShrink: 0 }} />
            <div>
              <strong style={{ color: 'var(--color-text-main)', display: 'block', fontSize: '0.95rem' }}>No se pueden guardar los cambios</strong>
              <span style={{ fontSize: '0.85rem', color: '#fca5a5' }}>{validationError}</span>
            </div>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: '2rem', alignItems: 'start' }}>
          
          {/* COLUMNA IZQUIERDA - DATOS Y EVIDENCIAS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            
            {/* Tarjeta 1: Información del Cliente */}
            <section style={{ 
              backgroundColor: 'var(--color-surface)', 
              border: '1px solid var(--color-border)', 
              borderRadius: '16px', 
              padding: '1.5rem',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
                <User size={18} style={{ color: 'var(--color-primary)' }} />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-text-main)' }}>Datos Básicos del Cliente</h3>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem 2rem', fontSize: '0.9rem' }}>
                <div>
                  <span style={{ color: 'var(--color-text-muted)', display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', marginBottom: '2px' }}>Razón Social</span>
                  <strong style={{ color: 'var(--color-text-main)', fontSize: '1rem' }}>{devolucion.cabecera?.razonSocial || devolucion.razon_social}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--color-text-muted)', display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', marginBottom: '2px' }}>NIT / Cédula</span>
                  <strong style={{ color: 'var(--color-text-main)', fontSize: '1rem' }}>{devolucion.cabecera?.nit || devolucion.nit_cedula}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--color-text-muted)', display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', marginBottom: '2px' }}>Responsable</span>
                  <span style={{ color: 'var(--color-text-main)', fontWeight: 500 }}>{devolucion.cabecera?.responsable || devolucion.responsable}</span>
                </div>
                <div>
                  <span style={{ color: 'var(--color-text-muted)', display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', marginBottom: '2px' }}>Teléfono de Contacto</span>
                  <span style={{ color: 'var(--color-text-main)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Phone size={14} style={{ color: 'var(--color-text-muted)' }} /> {devolucion.cabecera?.telefono || devolucion.telefono}
                  </span>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <span style={{ color: 'var(--color-text-muted)', display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', marginBottom: '2px' }}>Correo Electrónico</span>
                  <span style={{ color: 'var(--color-text-main)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Mail size={14} style={{ color: 'var(--color-text-muted)' }} /> {devolucion.cabecera?.correo || devolucion.correo_responsable}
                  </span>
                </div>
              </div>
            </section>

            {/* Tarjeta 2: Factura de Compra */}
            <section style={{ 
              backgroundColor: 'var(--color-surface)', 
              border: '1px solid var(--color-border)', 
              borderRadius: '16px', 
              padding: '1.5rem',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
                <FileText size={18} style={{ color: 'var(--color-primary)' }} />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-text-main)' }}>Factura de Venta Vinculada</h3>
              </div>

              {devolucion.factura_url ? (
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between', 
                  padding: '1rem', 
                  backgroundColor: 'var(--color-surface)', 
                  border: '1px solid var(--color-border)', 
                  borderRadius: '10px' 
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ padding: '0.5rem', backgroundColor: 'rgba(255,255,255,0.03)', color: 'var(--color-primary)', borderRadius: '6px' }}>
                      <FileText size={24} />
                    </div>
                    <div>
                      <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-main)', fontWeight: 600 }}>Factura_Soporte_Compra.pdf</span>
                      <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Evidencia obligatoria de adquisición</span>
                    </div>
                  </div>
                  <a 
                    href={downloadUrls[devolucion.factura_url] || devolucion.factura_url} 
                    target="_blank" 
                    rel="noreferrer" 
                    className="btn btn-primary"
                    style={{ 
                      fontSize: '0.8rem', 
                      padding: '0.4rem 1rem', 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '0.5rem',
                      textDecoration: 'none'
                    }}
                  >
                    <ExternalLink size={14} /> Abrir Factura
                  </a>
                </div>
              ) : (
                <div style={{ 
                  padding: '1rem', 
                  backgroundColor: 'rgba(229, 9, 20, 0.03)', 
                  border: '1px dashed rgba(229, 9, 20, 0.2)', 
                  borderRadius: '10px',
                  color: 'var(--color-text-muted)',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <AlertTriangle size={16} style={{ color: 'var(--color-primary)' }} />
                  No se registró URL de factura para este caso (Soporte simulado).
                </div>
              )}
            </section>

            {/* Tarjeta 3: Visor de Productos y Evidencias Fotográficas Separadas (CA1) */}
            <section style={{ 
              backgroundColor: 'var(--color-surface)', 
              border: '1px solid var(--color-border)', 
              borderRadius: '16px', 
              padding: '1.5rem',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
                <Package size={18} style={{ color: 'var(--color-primary)' }} />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-text-main)' }}>Productos a Auditar ({devolucion.productos?.length || 0})</h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {(devolucion.productos || []).map((prod, index) => {
                  const productPhotos = prod.fotos || [];
                  return (
                    <div 
                      key={index} 
                      style={{ 
                        border: '1px solid var(--color-border)', 
                        borderRadius: '12px', 
                        backgroundColor: 'var(--color-bg-base)', 
                        padding: '1.25rem',
                        position: 'relative'
                      }}
                    >
                      {/* Cabecera del producto aislado (CA1) */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
                        <div>
                          <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', fontWeight: 600, display: 'block', textTransform: 'uppercase' }}>PRODUCTO #{index+1}</span>
                          <strong style={{ color: 'var(--color-primary)', fontSize: '1.1rem' }}>{prod.codigo}</strong>
                          <span style={{ color: 'var(--color-text-main)', fontSize: '0.85rem', marginLeft: '8px', padding: '1px 6px', backgroundColor: 'var(--color-border)', borderRadius: '4px' }}>
                            Serial del Equipo / Lote: <strong>{prod.serial_of_the_item_lot}</strong>
                          </span>
                        </div>
                        <div style={{ 
                          color: 'var(--color-warning)', 
                          backgroundColor: 'rgba(245, 158, 11, 0.08)', 
                          border: '1px solid rgba(245, 158, 11, 0.2)',
                          borderRadius: '6px', 
                          padding: '0.2rem 0.6rem', 
                          fontSize: '0.75rem', 
                          fontWeight: 700 
                        }}>
                          Causa: {(prod.causa || prod.causa_devolucion || '').replace(/_/g, ' ')}
                        </div>
                      </div>

                      {/* Descripción de novedad */}
                      <div style={{ marginBottom: '1.25rem' }}>
                        <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: '3px' }}>Novedad Declarada</span>
                        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', margin: 0, fontStyle: 'italic', backgroundColor: 'var(--color-surface)', padding: '0.75rem', borderRadius: '8px', borderLeft: '3px solid var(--color-border)' }}>
                          "{prod.descripcion || prod.descripcion_novedad}"
                        </p>
                      </div>

                      {/* Galería aislada de evidencias por producto (CA1) */}
                      <div>
                        <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: '6px', fontWeight: 600 }}>
                          Evidencias de este producto ({productPhotos.length})
                        </span>
                        
                        {productPhotos.length > 0 ? (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '0.75rem' }}>
                            {productPhotos.map((foto, fIdx) => {
                              let fotoUrl = typeof foto === 'string' ? foto : URL.createObjectURL(foto);
                              if (typeof foto === 'string' && downloadUrls[foto]) {
                                fotoUrl = downloadUrls[foto];
                              }
                              return (
                                <div 
                                  key={fIdx}
                                  onClick={() => setLightboxImage(fotoUrl)}
                                  style={{ 
                                    aspectRatio: '1', 
                                    backgroundColor: 'var(--color-bg-base)', 
                                    border: '1px solid var(--color-border)', 
                                    borderRadius: '8px', 
                                    overflow: 'hidden', 
                                    position: 'relative', 
                                    cursor: 'pointer',
                                    transition: 'all 0.2s'
                                  }}
                                  onMouseOver={(e) => {
                                    e.currentTarget.style.borderColor = 'var(--color-primary)';
                                    e.currentTarget.style.transform = 'scale(1.03)';
                                  }}
                                  onMouseOut={(e) => {
                                    e.currentTarget.style.borderColor = 'var(--color-border)';
                                    e.currentTarget.style.transform = 'scale(1)';
                                  }}
                                >
                                  <img 
                                    src={fotoUrl} 
                                    alt={`Evidencia ${fIdx+1}`} 
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                                  />
                                  <div style={{ 
                                    position: 'absolute', 
                                    bottom: 0, left: 0, right: 0, 
                                    background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)', 
                                    padding: '4px', 
                                    textAlign: 'center', 
                                    fontSize: '0.65rem', 
                                    color: 'var(--color-text-main)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '2px'
                                  }}>
                                    <Maximize2 size={10} /> Ampliar
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div style={{ 
                            padding: '1rem', 
                            backgroundColor: 'var(--color-surface)', 
                            border: '1px dashed var(--color-border)', 
                            borderRadius: '8px', 
                            textAlign: 'center', 
                            color: 'var(--color-text-muted)', 
                            fontSize: '0.8rem' 
                          }}>
                            No se cargaron imágenes para este ítem.
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* COLUMNA DERECHA - GESTIÓN OPERATIVA Y AUDITORÍA */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            
            {/* Formulario de Gestión Operativa (Campos editables) */}
            <form onSubmit={handleSave} style={{ 
              backgroundColor: 'var(--color-surface)', 
              border: '1px solid var(--color-border)', 
              borderRadius: '16px', 
              padding: '1.5rem',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
                <Briefcase size={18} style={{ color: 'var(--color-primary)' }} />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-text-main)' }}>Panel de Gestión Operativa</h3>
              </div>

              {/* Notas Internas (Privadas - CA3) */}
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--color-text-main)', fontWeight: 600 }}>Notas de Operaciones (Privadas)</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '3px', textTransform: 'uppercase', fontWeight: 700, backgroundColor: 'rgba(229, 9, 20, 0.08)', padding: '2px 6px', borderRadius: '4px' }}>
                    <Lock size={10} /> Privado Gestor
                  </span>
                </label>
                <textarea 
                  rows="3" 
                  className="form-input"
                  placeholder="Escriba comentarios para control interno del equipo logístico. No visible en el portal cliente..."
                  value={comentariosGestor}
                  onChange={(e) => setComentariosGestor(e.target.value)}
                  style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text-main)', fontSize: '0.85rem', lineHeight: '1.4' }}
                />
                <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', marginTop: '4px', display: 'block' }}>
                  * Este campo se guarda de forma aislada y nunca se expone en la API o funciones públicas (CA3).
                </span>
              </div>

              {/* Informe de Diagnóstico Físico */}
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label className="form-label" style={{ color: 'var(--color-text-main)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <FileSignature size={14} style={{ color: 'var(--color-primary)' }} /> Informe de Diagnóstico Técnico
                </label>
                <textarea 
                  rows="3" 
                  className="form-input"
                  placeholder="Detalles técnicos de la inspección física de los productos, embalajes y estado de los seriales..."
                  value={informeDiagnostico}
                  onChange={(e) => setInformeDiagnostico(e.target.value)}
                  style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text-main)', fontSize: '0.85rem', lineHeight: '1.4' }}
                />
              </div>

              {/* Transición de Estados (CA2) */}
              <div style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '10px', padding: '1rem', marginBottom: '1.5rem' }}>
                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label className="form-label" style={{ color: 'var(--color-text-main)', fontWeight: 700 }}>Cambiar Estado Global</label>
                  <select 
                    className="form-input"
                    value={nuevoEstado}
                    onChange={(e) => setNuevoEstado(e.target.value)}
                    style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text-main)', fontWeight: 700 }}
                  >
                    {ESTADOS.map(st => (
                      <option key={st.value} value={st.value}>{st.label}</option>
                    ))}
                  </select>
                </div>

                {/* Comentario de transición obligatorio si el estado es diferente (CA2) */}
                {nuevoEstado !== devolucion.estado_actual && (
                  <div className="form-group animate-fade-in" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ color: 'var(--color-warning)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <AlertTriangle size={14} /> Comentario de actualización (Público) *
                    </label>
                    <textarea 
                      rows="2" 
                      className="form-input"
                      placeholder="Indique la justificación del cambio de estado. Este mensaje será visible inmediatamente en el historial público del cliente."
                      value={comentarioActualizacion}
                      onChange={(e) => setComentarioActualizacion(e.target.value)}
                      required
                      style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-warning)40', color: 'var(--color-text-main)', fontSize: '0.85rem' }}
                    />
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-warning)', marginTop: '4px', display: 'block' }}>
                      Requerido para guardar la transición de estado (CA2).
                    </span>
                  </div>
                )}
              </div>

              {/* Botón de Guardar */}
              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={saving}
                style={{ 
                  width: '100%', 
                  padding: '0.75rem', 
                  borderRadius: '8px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  gap: '0.5rem',
                  fontWeight: 600,
                  fontSize: '0.9rem'
                }}
              >
                {saving ? (
                  <>
                    <Clock className="animate-spin" size={18} style={{ animation: 'spin 1s linear infinite' }} /> Guardando cambios...
                  </>
                ) : (
                  <>
                    <Save size={18} /> Guardar Expediente
                  </>
                )}
              </button>
            </form>

            {/* Línea de Tiempo (Historial de cambios reactivo - CA2) */}
            <section style={{ 
              backgroundColor: 'var(--color-surface)', 
              border: '1px solid var(--color-border)', 
              borderRadius: '16px', 
              padding: '1.5rem',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
                <Clock size={18} style={{ color: 'var(--color-primary)' }} />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-text-main)' }}>Historial y Trazabilidad</h3>
              </div>

              {devolucion.historial && devolucion.historial.length > 0 ? (
                <div style={{ position: 'relative', borderLeft: '2px solid var(--color-border)', marginLeft: '1rem', paddingLeft: '1.5rem' }}>
                  {[...devolucion.historial].reverse().map((evt, idx) => {
                    const { color, bg } = getStatusColor(evt.estado);
                    return (
                      <div key={idx} style={{ position: 'relative', marginBottom: '1.5rem' }}>
                        {/* Bullet del historial */}
                        <div style={{ 
                          position: 'absolute', 
                          left: '-2.05rem', 
                          top: '0.25rem', 
                          backgroundColor: 'var(--color-surface)', 
                          color: color,
                          border: `2px solid ${color}`,
                          borderRadius: '50%',
                          width: '18px',
                          height: '18px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '8px'
                        }}>
                          {idx === 0 ? <Check size={10} /> : <div style={{ width: '4px', height: '4px', backgroundColor: color, borderRadius: '50%' }} />}
                        </div>

                        {/* Contenido del evento */}
                        <div style={{ fontSize: '0.85rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ 
                              color: color, 
                              backgroundColor: bg, 
                              padding: '1px 6px', 
                              borderRadius: '4px', 
                              fontSize: '0.7rem', 
                              fontWeight: 700 
                            }}>
                              {evt.estado}
                            </span>
                            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                              {evt.fecha ? new Date(evt.fecha).toLocaleString('es-CO') : 'N/A'}
                            </span>
                          </div>
                          
                          {evt.actualizado_por && (
                            <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '2px', fontWeight: 500 }}>
                              Actualizado por: <strong style={{ color: 'var(--color-text-main)' }}>{evt.actualizado_por}</strong>
                            </span>
                          )}

                          {evt.comentario && (
                            <p style={{ 
                              fontSize: '0.8rem', 
                              marginTop: '0.4rem', 
                              color: 'var(--color-text-muted)', 
                              backgroundColor: 'var(--color-surface)', 
                              padding: '0.5rem 0.75rem', 
                              borderRadius: '6px',
                              border: '1px solid var(--color-border)',
                              lineHeight: '1.35'
                            }}>
                              {evt.comentario}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', margin: 0, textAlign: 'center', padding: '1rem 0' }}>
                  No hay transiciones de estado registradas aún.
                </p>
              )}
            </section>
          </div>
        </div>


      {/* LIGHTBOX MODAL PARA IMÁGENES A PANTALLA COMPLETA (CA1) */}
      {lightboxImage && (
        <div 
          onClick={() => setLightboxImage(null)}
          style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(5, 5, 5, 0.95)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            animation: 'fadeIn 0.2s ease-out'
          }}
        >
          {/* Botón de cerrar Lightbox */}
          <button 
            onClick={() => setLightboxImage(null)}
            style={{
              position: 'absolute',
              top: '1.5rem',
              right: '1.5rem',
              backgroundColor: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--color-text-main)',
              cursor: 'pointer',
              transition: 'all 0.15s'
            }}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'var(--color-primary)'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.06)'}
          >
            <X size={20} />
          </button>

          {/* Imagen de alta resolución */}
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '90%',
              maxHeight: '85%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '1rem'
            }}
          >
            <img 
              src={lightboxImage} 
              alt="Evidencia fotográfica ampliada" 
              style={{ 
                maxWidth: '100%', 
                maxHeight: '100%', 
                objectFit: 'contain', 
                borderRadius: '8px',
                boxShadow: '0 10px 40px rgba(0,0,0,0.8)',
                border: '1px solid rgba(255,255,255,0.05)'
              }} 
            />
            <span style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>Presiona ESC o haz clic afuera para cerrar la vista</span>
          </div>
        </div>
      )}

    </LayoutBase>
  );
};

export default DetalleGestion;
