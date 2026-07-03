import React from 'react';
import { useAuth } from '../auth/AuthProvider';
import { LogOut, Clock } from 'lucide-react';
import { auth } from '@devoluciones/compartido/nucleo/firebase';
import { signOut } from 'firebase/auth';
import LayoutBase from '@devoluciones/compartido/componentes/LayoutBase';
import Logo from '@devoluciones/compartido/componentes/Logo';

const EnEspera = () => {
  const { currentUser } = useAuth();

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error al cerrar sesión", error);
    }
  };

  return (
    <LayoutBase>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        minHeight: '60vh', // Para dar "aire" al diseño centrado (60-30-10)
        backgroundColor: 'var(--color-bg-base, #f3f4f6)' // 60% fondo gris
      }}>
        <div className="animate-fade-in" style={{
          backgroundColor: 'var(--surface-card, #ffffff)', // 30% tarjeta blanca
          border: '1px solid var(--color-border, #e5e7eb)',
          borderRadius: 'var(--radius-xl, 1rem)',
          padding: '2.5rem',
          width: '100%',
          maxWidth: '480px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          textAlign: 'center',
          color: 'var(--color-text-main, #000000)'
        }}>
          
          {/* Identidad visual centralizada */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
            <Logo variant="rojo" height={48} />
          </div>

          {/* Icono primario rojo */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
            <Clock style={{ width: '64px', height: '64px', color: 'var(--color-primary, #e50914)' }} />
          </div>
          
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--color-text-main, #000000)' }}>
            Solicitud en Espera
          </h2>
          
          <p style={{ color: 'var(--color-text-muted, #6b7280)', marginBottom: '1.5rem' }}>
            Hola {currentUser?.email},
          </p>

          <div style={{
            backgroundColor: 'var(--color-bg-base, #f9fafb)',
            border: '1px solid var(--color-border, #e5e7eb)',
            borderRadius: 'var(--radius-md, 0.5rem)',
            padding: '1rem',
            marginBottom: '2rem',
            fontSize: '0.9rem',
            lineHeight: '1.5'
          }}>
            Tu cuenta ha sido creada y está pendiente de aprobación por un administrador. 
            Te notificaremos una vez que tu acceso haya sido habilitado para ingresar al portal de gestión.
          </div>

          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <button
              onClick={handleLogout}
              className="btn btn-primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0.75rem 1.5rem',
                backgroundColor: 'var(--color-primary, #e50914)',
                color: '#ffffff',
                border: 'none',
                borderRadius: 'var(--radius-md, 0.5rem)',
                fontWeight: 'bold',
                cursor: 'pointer',
                gap: '0.5rem',
                width: '100%',
                transition: 'background-color 0.2s'
              }}
              onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#cc0000'; }}
              onMouseOut={(e) => { e.currentTarget.style.backgroundColor = 'var(--color-primary, #e50914)'; }}
            >
              <LogOut size={18} />
              Cerrar Sesión
            </button>
          </div>
        </div>
      </div>
    </LayoutBase>
  );
};

export default EnEspera;
