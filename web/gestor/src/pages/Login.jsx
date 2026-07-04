import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@devoluciones/compartido/nucleo/firebase';
import { useAuth } from '../auth/AuthProvider';
import { AlertCircle, PackageSearch } from 'lucide-react';

const Login = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { loginWithGoogle, loginWithMicrosoft } = useAuth();

  const handleLoginSuccess = async (user) => {
    try {
      const userDocRef = doc(db, 'usuarios', user.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        const userData = userDoc.data();
        if (userData.rol === 'GESTOR' || userData.rol === 'ADMINISTRADOR') {
          navigate('/dashboard');
        } else if (userData.rol === 'PENDIENTE') {
          navigate('/en-espera');
        } else {
          setError('Acceso denegado. No tienes permisos válidos.');
        }
      } else {
        // El AuthProvider ya habrá creado el documento o lo creará
        navigate('/en-espera');
      }
    } catch (err) {
      console.error(err);
      setError('Error al verificar permisos.');
    }
  };

  const handleProviderLogin = async (providerName) => {
    setError('');
    setLoading(true);
    try {
      let user;
      if (providerName === 'google') {
        user = await loginWithGoogle();
      } else {
        user = await loginWithMicrosoft();
      }
      await handleLoginSuccess(user);
    } catch (err) {
      console.error(err);
      setError(err.message || `Error al iniciar sesión con ${providerName}.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'var(--color-bg-base)',
      backgroundImage: 'radial-gradient(circle at 10% 20%, rgba(229, 9, 20, 0.08) 0%, transparent 40%)',
      padding: '1rem',
      color: 'var(--color-text-main)'
    }}>
      <div className="animate-fade-in" style={{ width: '100%', maxWidth: '440px' }}>
        
        {/* Logo / Branding */}
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{ 
            display: 'inline-flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            width: '64px', 
            height: '64px', 
            borderRadius: '20px', 
            backgroundColor: 'rgba(229, 9, 20, 0.1)', 
            border: '1px solid rgba(229, 9, 20, 0.3)',
            color: 'var(--color-primary)',
            marginBottom: '1.25rem',
            boxShadow: '0 0 20px rgba(229, 9, 20, 0.2)'
          }}>
            <PackageSearch size={34} />
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.025em', marginBottom: '0.75rem', color: 'var(--color-text-main)' }}>
            Portal del Gestor
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem', maxWidth: '300px', margin: '0 auto' }}>
            Acceso exclusivo para colaboradores autorizados de Tronex.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div style={{ 
            padding: '1rem', 
            backgroundColor: 'rgba(229, 9, 20, 0.12)', 
            border: '1px solid rgba(229, 9, 20, 0.2)',
            color: '#ff6b6b', 
            borderRadius: 'var(--radius-lg)', 
            marginBottom: '2rem', 
            display: 'flex', 
            alignItems: 'flex-start', 
            gap: '0.875rem',
            fontSize: '0.9rem',
            lineHeight: '1.4'
          }}>
            <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '1px' }} />
            <div>{error}</div>
          </div>
        )}

        {/* Login Card */}
        <div style={{
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-2xl)',
          padding: '2.5rem',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem'
        }}>
          
          <p style={{ 
            textAlign: 'center', 
            fontSize: '0.85rem', 
            color: 'var(--color-text-muted)', 
            fontWeight: 600, 
            textTransform: 'uppercase', 
            letterSpacing: '0.1em',
            marginBottom: '0.5rem'
          }}>
            Selecciona tu cuenta corporativa
          </p>

          {/* Google Login Button */}
          <button 
            onClick={() => handleProviderLogin('google')}
            disabled={loading}
            style={{ 
              padding: '0.875rem', 
              fontSize: '1rem',
              backgroundColor: '#ffffff',
              color: '#1f1f1f',
              border: 'none',
              width: '100%',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '0.75rem',
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              borderRadius: 'var(--radius-md)',
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
              opacity: loading ? 0.7 : 1,
              transform: 'scale(1)',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            }} 
            onMouseOver={(e) => { if(!loading) { e.currentTarget.style.backgroundColor = '#f8f9fa'; e.currentTarget.style.transform = 'translateY(-2px)'; } }}
            onMouseOut={(e) => { if(!loading) { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.transform = 'translateY(0)'; } }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            <span>Continuar con Google</span>
          </button>

          {/* Microsoft Login Button */}
          <button 
            onClick={() => handleProviderLogin('microsoft')}
            disabled={loading}
            style={{ 
              padding: '0.875rem', 
              fontSize: '1rem',
              backgroundColor: 'var(--color-surface-hover)',
              color: 'var(--color-text-main)',
              border: '1px solid var(--color-border)',
              width: '100%',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '0.75rem',
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              borderRadius: 'var(--radius-md)',
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
              opacity: loading ? 0.7 : 1,
              transform: 'scale(1)'
            }} 
            onMouseOver={(e) => { if(!loading) { e.currentTarget.style.backgroundColor = 'var(--color-border)'; e.currentTarget.style.transform = 'translateY(-2px)'; } }}
            onMouseOut={(e) => { if(!loading) { e.currentTarget.style.backgroundColor = 'var(--color-surface-hover)'; e.currentTarget.style.transform = 'translateY(0)'; } }}
          >
            <svg width="20" height="20" viewBox="0 0 23 23" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="0" y="0" width="9.5" height="9.5" fill="#F25022"/>
              <rect x="10.5" y="0" width="9.5" height="9.5" fill="#7FBA00"/>
              <rect x="0" y="10.5" width="9.5" height="9.5" fill="#00A4EF"/>
              <rect x="10.5" y="10.5" width="9.5" height="9.5" fill="#FFB900"/>
            </svg>
            <span>Continuar con Microsoft</span>
          </button>

          <div style={{ marginTop: '1rem', textAlign: 'center' }}>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', lineHeight: '1.5' }}>
              Al iniciar sesión, aceptas nuestras políticas de seguridad y uso de datos corporativos.
            </p>
          </div>

        </div>

        <div style={{ textAlign: 'center', marginTop: '2rem' }}>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
            ¿Problemas para acceder? <br /> 
            <span style={{ color: 'var(--color-primary)', fontWeight: 600, cursor: 'pointer' }}>Contacta a Soporte IT</span>
          </p>
        </div>

      </div>
    </div>
  );
};

export default Login;
