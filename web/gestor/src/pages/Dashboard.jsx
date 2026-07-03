import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { collection, doc, getDoc, onSnapshot, addDoc } from 'firebase/firestore';
import { auth, db } from '@devoluciones/compartido/nucleo/firebase';
import { 
  LogOut, Filter, Search, Calendar, RefreshCw, 
  Plus, CheckCircle2, AlertTriangle, FileText, 
  HelpCircle, Eye, ShieldCheck, AlertCircle,
  Clock, Users
} from 'lucide-react';

import { CAUSAS_DEVOLUCION, GRUPOS_CAUSAS } from '@devoluciones/compartido/nucleo/constantes';
import LayoutBase from '@devoluciones/compartido/componentes/LayoutBase';
const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [devoluciones, setDevoluciones] = useState([]);
  


  // Filters State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterState, setFilterState] = useState('All');
  const [filterCause, setFilterCause] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // 1. Proteger Acceso y Verificar Rol (CA1)
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      if (!currentUser) {
        navigate('/login');
      } else {
        try {
          const userDocRef = doc(db, 'usuarios', currentUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            const userData = userDoc.data();
            if (userData.rol === 'GESTOR' || userData.rol === 'ADMINISTRADOR') {
              setUser({ ...currentUser, profile: userData });
            } else {
              await signOut(auth);
              navigate('/login');
            }
          } else {
            await signOut(auth);
            navigate('/login');
          }
        } catch (err) {
          console.error("Error al validar rol:", err);
          await signOut(auth);
          navigate('/login');
        }
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, [navigate]);

  // 2. Sincronización en Tiempo Real con Firestore (CA2 / onSnapshot)
  useEffect(() => {
    if (authLoading || !user) return;

    setLoading(true);
    const devolucionesRef = collection(db, 'devoluciones');

    const unsubscribe = onSnapshot(devolucionesRef, (snapshot) => {
      const items = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() });
      });
      setDevoluciones(items);
      setLoading(false);
    }, (err) => {
      console.error("Error en onSnapshot:", err);
      setError('Error al sincronizar datos en tiempo real de Firestore.');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [authLoading, user]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/login');
    } catch (err) {
      console.error(err);
    }
  };



  // 4. Calcular Métricas de Control de forma Global (CA2)
  const totalPendientes = devoluciones.filter(d => (d.estado_actual || d.estado) === 'PENDIENTE').length;
  const totalEnRevision = devoluciones.filter(d => (d.estado_actual || d.estado) === 'EN_REVISION').length;
  const totalResueltas = devoluciones.filter(d => 
    ['APROBADA', 'APROBADO', 'RECHAZADA', 'RECHAZADO', 'COMPLETADO'].includes(d.estado_actual || d.estado)
  ).length;

  // 5. Aplicar Filtros y Búsquedas en Memoria (CA3)
  const filteredDevoluciones = devoluciones
    .filter((d) => {
      // Búsqueda Rápida
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      const tracking = (d.numero_seguimiento || '').toLowerCase();
      const nit = (d.cabecera?.nit || d.nit_cedula || '').toLowerCase();
      const razon = (d.cabecera?.razonSocial || d.razon_social || '').toLowerCase();
      return tracking.includes(term) || nit.includes(term) || razon.includes(term);
    })
    .filter((d) => {
      // Filtro de Estado
      if (filterState === 'All') return true;
      const state = d.estado_actual || d.estado || '';
      if (filterState === 'RESUELTAS') {
        return ['APROBADA', 'APROBADO', 'RECHAZADA', 'RECHAZADO', 'COMPLETADO'].includes(state);
      }
      return state === filterState;
    })
    .filter((d) => {
      // Filtro de Causa de Devolución (Agrupación Lógica)
      if (filterCause === 'All') return true;
      const productos = d.productos || [];
      const valoresPermitidos = GRUPOS_CAUSAS[filterCause] || [filterCause];
      return productos.some(p => valoresPermitidos.includes(p.causa || p.causa_devolucion || ''));
    })
    .filter((d) => {
      // Filtro de Fechas
      if (!startDate && !endDate) return true;
      const dateStr = d.fecha_creacion || d.metadata?.created_at;
      if (!dateStr) return false;
      const date = new Date(dateStr);
      
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        if (date < start) return false;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (date > end) return false;
      }
      return true;
    })
    .sort((a, b) => {
      // Ordenar Cronológicamente Descendente (Más Recientes Primero)
      const dateA = a.fecha_creacion ? new Date(a.fecha_creacion) : new Date(0);
      const dateB = b.fecha_creacion ? new Date(b.fecha_creacion) : new Date(0);
      return dateB - dateA;
    });

  const renderStatusBadge = (status) => {
    let color = 'var(--color-secondary)';
    let bgColor = 'rgba(51, 51, 51, 0.1)';
    let text = status;

    if (status === 'PENDIENTE') {
      color = 'var(--color-warning)';
      bgColor = 'rgba(245, 158, 11, 0.1)';
      text = 'PENDIENTE';
    } else if (status === 'EN_REVISION') {
      color = '#3b82f6';
      bgColor = 'rgba(59, 130, 246, 0.1)';
      text = 'EN REVISIÓN';
    } else if (status === 'APROBADA' || status === 'APROBADO') {
      color = 'var(--color-success)';
      bgColor = 'rgba(16, 185, 129, 0.1)';
      text = 'APROBADA';
    } else if (status === 'RECHAZADA' || status === 'RECHAZADO') {
      color = 'var(--color-error)';
      bgColor = 'rgba(229, 9, 20, 0.1)';
      text = 'RECHAZADA';
    } else if (status === 'COMPLETADO') {
      color = '#6b7280';
      bgColor = 'rgba(107, 114, 128, 0.1)';
      text = 'COMPLETADO';
    }

    return (
      <span style={{ 
        color: color, 
        backgroundColor: bgColor, 
        padding: '0.25rem 0.75rem', 
        borderRadius: '9999px', 
        fontSize: '0.75rem', 
        fontWeight: 700,
        border: `1px solid ${color}40`,
        display: 'inline-block'
      }}>
        {text}
      </span>
    );
  };

  if (authLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--color-bg-base)', color: 'var(--color-text-main)' }}>
        <div style={{ textAlign: 'center' }}>
          <RefreshCw className="animate-spin" size={40} style={{ color: 'var(--color-primary)', margin: '0 auto 1rem', animation: 'spin 1s linear infinite' }} />
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>Verificando credenciales de acceso...</p>
        </div>
      </div>
    );
  }

  return (
    <LayoutBase 
      customHeaderLeft={
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ padding: '0.5rem', backgroundColor: 'rgba(229, 9, 20, 0.1)', color: '#E50914', borderRadius: '10px' }}>
            <ShieldCheck size={24} />
          </div>
          <div>
            <span style={{ fontSize: '1.1rem', fontWeight: 700, display: 'block', lineHeight: 1.1, color: 'var(--color-text-main)' }}>Gestor Operativo</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Devoluciones MVP Core</span>
          </div>
        </div>
      }
      rightNav={
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          {user?.profile?.rol === 'ADMINISTRADOR' && (
            <button 
              onClick={() => navigate('/admin/usuarios')}
              className="btn btn-outline"
              style={{
                border: '1px solid var(--color-border)', 
                color: 'var(--color-primary)', 
                padding: '0.5rem 1rem', 
                fontSize: '0.85rem',
                backgroundColor: 'rgba(229, 9, 20, 0.05)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontWeight: 600
              }}
              onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'rgba(229, 9, 20, 0.15)'}
              onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'rgba(229, 9, 20, 0.05)'}
              title="Gestión de Accesos"
            >
              <Users size={16} /> Usuarios
            </button>
          )}
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 600, display: 'block', color: 'var(--color-text-main)' }}>
              {user?.profile?.nombre || 'Gestor'}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', display: 'block' }}>
              {user?.profile?.email || user?.email}
            </span>
          </div>
          <div style={{ width: '1px', height: '30px', backgroundColor: 'var(--color-border)' }}></div>
          <button 
            onClick={handleLogout} 
            className="btn btn-outline" 
            style={{ 
              border: '1px solid var(--color-border)', 
              color: 'var(--color-text-main)', 
              padding: '0.5rem 1rem', 
              fontSize: '0.85rem',
              backgroundColor: 'transparent',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'rgba(229, 9, 20, 0.1)'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          >
            <LogOut size={16} /> Cerrar Sesión
          </button>
        </div>
      }
    >
        
        {/* Title and Tester Actions */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-text-main)' }}>Bandeja de Solicitudes</h1>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>Gestiona, audita y actualiza el estado de las devoluciones del portal cliente.</p>
          </div>
        </div>

        {/* METRICS DASHBOARD CARDS (CA2 - REALTIME SYNCHRONIZED) */}
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
          
          {/* Card Pendientes */}
          <div style={{ 
            backgroundColor: 'var(--color-surface)', 
            border: '1px solid var(--color-border)', 
            borderLeft: '4px solid var(--color-warning)',
            borderRadius: 'var(--radius-xl)', 
            padding: '1.5rem',
            boxShadow: '0 4px 6px rgba(0,0,0,0.15)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Solicitudes Pendientes
              </span>
              <div style={{ padding: '0.4rem', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--color-warning)', borderRadius: '8px' }}>
                <AlertTriangle size={18} />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
              <span style={{ fontSize: '2.5rem', fontWeight: 700, color: 'var(--color-text-main)' }}>{totalPendientes}</span>
              <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>sin procesar</span>
            </div>
          </div>

          {/* Card En Revisión */}
          <div style={{ 
            backgroundColor: 'var(--color-surface)', 
            border: '1px solid var(--color-border)', 
            borderLeft: '4px solid #3b82f6',
            borderRadius: 'var(--radius-xl)', 
            padding: '1.5rem',
            boxShadow: '0 4px 6px rgba(0,0,0,0.15)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                En Diagnóstico
              </span>
              <div style={{ padding: '0.4rem', backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', borderRadius: '8px' }}>
                <Clock size={18} />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
              <span style={{ fontSize: '2.5rem', fontWeight: 700, color: 'var(--color-text-main)' }}>{totalEnRevision}</span>
              <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>en evaluación técnica</span>
            </div>
          </div>

          {/* Card Resueltas */}
          <div style={{ 
            backgroundColor: 'var(--color-surface)', 
            border: '1px solid var(--color-border)', 
            borderLeft: '4px solid var(--color-success)',
            borderRadius: 'var(--radius-xl)', 
            padding: '1.5rem',
            boxShadow: '0 4px 6px rgba(0,0,0,0.15)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Casos Resueltos
              </span>
              <div style={{ padding: '0.4rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--color-success)', borderRadius: '8px' }}>
                <CheckCircle2 size={18} />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
              <span style={{ fontSize: '2.5rem', fontWeight: 700, color: 'var(--color-text-main)' }}>{totalResueltas}</span>
              <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>aprobados o rechazados</span>
            </div>
          </div>

        </section>

        {/* FILTERS AREA (CA3 - Table filters instantly) */}
        <section style={{ 
          backgroundColor: 'var(--color-surface)', 
          border: '1px solid var(--color-border)', 
          borderRadius: 'var(--radius-xl)', 
          padding: '1.5rem', 
          marginBottom: '2rem' 
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', color: 'var(--color-text-main)' }}>
            <Filter size={18} style={{ color: 'var(--color-primary)' }} />
            <span style={{ fontWeight: 600 }}>Filtrar y Buscar Solicitudes</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            
            {/* Buscador de texto */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>Búsqueda Rápida</label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }}>
                  <Search size={16} />
                </span>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="NIT, Seguimiento o Razón"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text-main)', paddingLeft: '34px', fontSize: '0.875rem' }}
                />
              </div>
            </div>

            {/* Filtro de Estado */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>Estado Actual</label>
              <select 
                className="form-input" 
                value={filterState}
                onChange={(e) => setFilterState(e.target.value)}
                style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text-main)', fontSize: '0.875rem' }}
              >
                <option value="All">Todos los Estados</option>
                <option value="PENDIENTE">Pendientes</option>
                <option value="EN_REVISION">En Revisión</option>
                <option value="RESUELTAS">Resueltas (Aprobada / Rechazada)</option>
              </select>
            </div>

            {/* Filtro de Causa */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>Causa de Devolución (Productos)</label>
              <select 
                className="form-input" 
                value={filterCause}
                onChange={(e) => setFilterCause(e.target.value)}
                style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text-main)', fontSize: '0.875rem' }}
              >
                <option value="All">Todas las causas</option>
                {Object.keys(GRUPOS_CAUSAS).map(grupo => (
                  <option key={grupo} value={grupo}>{grupo}</option>
                ))}
              </select>
            </div>

            {/* Rango de Fechas: Desde */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>Desde Fecha</label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }}>
                  <Calendar size={16} />
                </span>
                <input 
                  type="date" 
                  className="form-input" 
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text-main)', paddingLeft: '34px', fontSize: '0.875rem' }}
                />
              </div>
            </div>

            {/* Rango de Fechas: Hasta */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>Hasta Fecha</label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }}>
                  <Calendar size={16} />
                </span>
                <input 
                  type="date" 
                  className="form-input" 
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text-main)', paddingLeft: '34px', fontSize: '0.875rem' }}
                />
              </div>
            </div>

          </div>
        </section>

        {/* DATA TABLE SECTION */}
        <section style={{ 
          backgroundColor: 'var(--color-surface)', 
          border: '1px solid var(--color-border)', 
          borderRadius: 'var(--radius-xl)', 
          boxShadow: '0 4px 6px rgba(0,0,0,0.15)',
          overflow: 'hidden'
        }}>
          
          <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 600, color: 'var(--color-text-main)' }}>Listado de Solicitudes</span>
            <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
              Mostrando <strong>{filteredDevoluciones.length}</strong> de {devoluciones.length} solicitudes
            </span>
          </div>

          {loading ? (
            <div style={{ padding: '4rem', textAlign: 'center' }}>
              <RefreshCw className="animate-spin" size={32} style={{ color: 'var(--color-primary)', margin: '0 auto 1rem', animation: 'spin 1s linear infinite' }} />
              <p style={{ color: 'var(--color-text-muted)' }}>Sincronizando con Firestore...</p>
            </div>
          ) : filteredDevoluciones.length === 0 ? (
            <div style={{ padding: '5rem 2rem', textAlign: 'center' }}>
              <div style={{ color: 'var(--color-text-muted)', marginBottom: '1rem' }}><FileText size={48} style={{ margin: '0 auto' }} /></div>
              <h3 style={{ color: 'var(--color-text-muted)', marginBottom: '0.5rem' }}>No se encontraron registros</h3>
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', maxWidth: '400px', margin: '0 auto' }}>
                Intenta ajustar los criterios de filtrado o espera a que se registren nuevas solicitudes desde el portal de clientes.
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--color-bg-base)', color: 'var(--color-text-muted)', borderBottom: '1px solid var(--color-border)' }}>
                    <th style={{ padding: '1rem 1.5rem', fontWeight: 600 }}>N° Seguimiento</th>
                    <th style={{ padding: '1rem 1.5rem', fontWeight: 600 }}>Fecha Registro</th>
                    <th style={{ padding: '1rem 1.5rem', fontWeight: 600 }}>Razón Social</th>
                    <th style={{ padding: '1rem 1.5rem', fontWeight: 600 }}>NIT / Cédula</th>
                    <th style={{ padding: '1rem 1.5rem', fontWeight: 600, textAlign: 'center' }}>N° Items</th>
                    <th style={{ padding: '1rem 1.5rem', fontWeight: 600 }}>Estado</th>
                    <th style={{ padding: '1rem 1.5rem', fontWeight: 600, textAlign: 'center' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDevoluciones.map((row) => {
                    const rNit = row.cabecera?.nit || row.nit_cedula || 'N/A';
                    const rRazon = row.cabecera?.razonSocial || row.razon_social || 'N/A';
                    const rDateStr = row.fecha_creacion || row.metadata?.created_at;
                    const rDate = rDateStr ? new Date(rDateStr).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'N/A';
                    const itemsCount = row.productos?.length || 0;
                    const rState = row.estado_actual || row.estado || 'PENDIENTE';

                    return (
                      <tr 
                        key={row.id} 
                        style={{ borderBottom: '1px solid var(--color-border)', transition: 'background-color 0.15s', cursor: 'pointer' }}
                        onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.02)'}
                        onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        onClick={() => navigate('/devolucion/' + row.id)}
                      >
                        <td style={{ padding: '1rem 1.5rem', fontWeight: 700, color: 'var(--color-primary)' }}>
                          {row.numero_seguimiento}
                        </td>
                        <td style={{ padding: '1rem 1.5rem', color: 'var(--color-text-muted)' }}>
                          {rDate}
                        </td>
                        <td style={{ padding: '1rem 1.5rem', color: 'var(--color-text-main)', fontWeight: 500, maxWidth: '240px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {rRazon}
                        </td>
                        <td style={{ padding: '1rem 1.5rem', color: 'var(--color-text-muted)' }}>
                          {rNit}
                        </td>
                        <td style={{ padding: '1rem 1.5rem', textAlign: 'center', color: 'var(--color-text-main)', fontWeight: 600 }}>
                          <span style={{ padding: '0.2rem 0.5rem', backgroundColor: 'var(--color-surface-hover)', borderRadius: '4px' }}>
                            {itemsCount}
                          </span>
                        </td>
                        <td style={{ padding: '1rem 1.5rem' }}>
                          {renderStatusBadge(rState)}
                        </td>
                        <td style={{ padding: '1rem 1.5rem', textAlign: 'center' }}>
                          <button 
                            className="btn btn-outline"
                            onClick={(e) => { e.stopPropagation(); navigate('/devolucion/' + row.id); }}
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', border: '1px solid var(--color-border)', color: 'var(--color-text-main)', gap: '4px' }}
                          >
                            <Eye size={13} style={{ color: 'var(--color-primary)' }} /> Detalle
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

        </section>

    </LayoutBase>
  );
};

export default Dashboard;
