import React, { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { db, app } from '@devoluciones/compartido/nucleo/firebase';
import { Check, X, Users, AlertCircle } from 'lucide-react';
import LayoutBase from '@devoluciones/compartido/componentes/LayoutBase';

const TarjetaSolicitud = ({ user, handleAction, actionLoading }) => {
  // Extraer iniciales
  const emailParts = user.email ? user.email.split('@')[0] : '?';
  const initial = emailParts.charAt(0).toUpperCase();

  return (
    <div className="card" style={{ 
      marginBottom: '1rem', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'space-between',
      gap: '1rem',
      padding: '1.5rem'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1, minWidth: 0 }}>
        <div style={{
          width: '48px',
          height: '48px',
          borderRadius: '50%',
          backgroundColor: 'var(--color-bg-base)',
          color: 'var(--color-primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.25rem',
          fontWeight: 'bold',
          flexShrink: 0
        }}>
          {initial}
        </div>
        <div style={{ minWidth: 0 }}>
          <p style={{ 
            fontWeight: 600, 
            color: 'var(--color-text-main)', 
            whiteSpace: 'nowrap', 
            overflow: 'hidden', 
            textOverflow: 'ellipsis',
            margin: 0
          }}>
            {user.email}
          </p>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', margin: 0, marginTop: '0.25rem' }}>
            Solicitado el: {new Date(user.fechaCreacion).toLocaleDateString()} a las {new Date(user.fechaCreacion).toLocaleTimeString()}
          </p>
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.75rem', flexShrink: 0 }}>
        <button
          onClick={() => handleAction(user.id, 'aprobar')}
          disabled={actionLoading === user.id}
          className="btn btn-primary"
          style={{ opacity: actionLoading === user.id ? 0.5 : 1 }}
          title="Aprobar Acceso"
        >
          <Check size={18} />
          Aprobar
        </button>
        <button
          onClick={() => handleAction(user.id, 'rechazar')}
          disabled={actionLoading === user.id}
          className="btn btn-outline"
          style={{ opacity: actionLoading === user.id ? 0.5 : 1 }}
          title="Rechazar y Eliminar"
        >
          <X size={18} />
          Rechazar
        </button>
      </div>
    </div>
  );
};

const AdminUsuarios = () => {
  const [usuariosPendientes, setUsuariosPendientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [error, setError] = useState('');
  
  const functions = getFunctions(app);

  useEffect(() => {
    const q = query(collection(db, 'usuarios'), where('rol', '==', 'PENDIENTE'));
    
    // Usamos onSnapshot para tener reactividad en tiempo real (notificación proactiva implícita)
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const users = [];
      querySnapshot.forEach((doc) => {
        users.push({ id: doc.id, ...doc.data() });
      });
      setUsuariosPendientes(users);
      setLoading(false);
    }, (err) => {
      console.error("Error al obtener usuarios:", err);
      setError('Error al cargar la lista de solicitudes.');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleAction = async (userId, action) => {
    setActionLoading(userId);
    setError('');
    try {
      const gestionarAcceso = httpsCallable(functions, 'gestionarAccesoUsuario');
      const result = await gestionarAcceso({ targetUserId: userId, action });
      if (result.data.success) {
        // La actualización de la lista se hará automáticamente vía onSnapshot
        console.log(`Usuario ${userId} procesado con acción ${action}`);
      }
    } catch (err) {
      console.error(`Error al ${action} usuario:`, err);
      setError(`Ocurrió un error al intentar ${action} el acceso. Verifica que tengas permisos de administrador.`);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <LayoutBase>
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
          Cargando solicitudes...
        </div>
      </LayoutBase>
    );
  }

  return (
    <LayoutBase>
      <div style={{ maxWidth: '800px', margin: '0 auto', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '2rem', gap: '1rem' }}>
          <div style={{ 
            backgroundColor: 'var(--color-bg-base)', 
            padding: '0.75rem', 
            borderRadius: 'var(--radius-lg)',
            color: 'var(--color-primary)'
          }}>
            <Users size={28} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.75rem', margin: 0, fontWeight: 700, color: 'var(--color-text-main)' }}>Gestión de Acceso</h1>
            <p style={{ color: 'var(--color-text-muted)', margin: 0, marginTop: '0.25rem' }}>
              Administra las solicitudes de registro al portal.
            </p>
          </div>
          {usuariosPendientes.length > 0 && (
            <span style={{
              marginLeft: 'auto',
              backgroundColor: 'var(--color-primary)',
              color: 'white',
              padding: '0.25rem 0.75rem',
              borderRadius: '999px',
              fontSize: '0.875rem',
              fontWeight: 600
            }}>
              {usuariosPendientes.length} pendientes
            </span>
          )}
        </div>

        {error && (
          <div style={{
            backgroundColor: '#fee2e2',
            borderLeft: '4px solid var(--color-error)',
            padding: '1rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            color: '#b91c1c',
            borderRadius: 'var(--radius-md)'
          }}>
            <AlertCircle size={20} />
            <p style={{ margin: 0, fontSize: '0.875rem' }}>{error}</p>
          </div>
        )}

        <div>
          {usuariosPendientes.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
              No hay solicitudes de acceso pendientes en este momento.
            </div>
          ) : (
            <div>
              {usuariosPendientes.map((user) => (
                <TarjetaSolicitud 
                  key={user.id} 
                  user={user} 
                  handleAction={handleAction} 
                  actionLoading={actionLoading} 
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </LayoutBase>
  );
};

export default AdminUsuarios;
