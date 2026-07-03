import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword, signOut, OAuthProvider, signInWithPopup } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@devoluciones/compartido/nucleo/firebase';
import { Lock, Mail, AlertCircle, PackageSearch, ArrowRight } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // 1. Iniciar sesión con Auth
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 2. Verificar rol en la colección 'usuarios' de Firestore
      const userDocRef = doc(db, 'usuarios', user.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        const userData = userDoc.data();
        if (userData.rol === 'GESTOR' || userData.rol === 'ADMINISTRADOR') {
          // Acceso autorizado
          navigate('/dashboard');
        } else if (userData.rol === 'PENDIENTE') {
          navigate('/en-espera');
        } else {
          // Rol no autorizado
          await signOut(auth);
          setError('Acceso denegado. No tienes permisos válidos.');
        }
      } else {
        // Documento no existe en Firestore, el AuthProvider lo creará y establecerá en PENDIENTE
        // Redirigimos a en-espera para que el AuthProvider tenga tiempo de crearlo
        navigate('/en-espera');
      }
    } catch (err) {
      console.error(err);
      let errorMsg = 'Error al iniciar sesión. Por favor, verifica tus datos.';
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        errorMsg = 'Correo o contraseña incorrectos.';
      } else if (err.code === 'auth/invalid-email') {
        errorMsg = 'El formato del correo no es válido.';
      }
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleMicrosoftLogin = async () => {
    setError('');
    setLoading(true);

    try {
      const provider = new OAuthProvider('microsoft.com');
      const tenantId = import.meta.env.VITE_MICROSOFT_TENANT_ID;
      
      provider.setCustomParameters({
        prompt: 'select_account',
        ...(tenantId ? { tenant: tenantId } : {})
      });

      const userCredential = await signInWithPopup(auth, provider);
      const user = userCredential.user;

      // Verificar rol en la colección 'usuarios' de Firestore
      const userDocRef = doc(db, 'usuarios', user.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        const userData = userDoc.data();
        if (userData.rol === 'GESTOR' || userData.rol === 'ADMINISTRADOR') {
          navigate('/dashboard');
        } else if (userData.rol === 'PENDIENTE') {
          navigate('/en-espera');
        } else {
          await signOut(auth);
          setError('Acceso denegado. No tienes permisos válidos.');
        }
      } else {
        // El AuthProvider creará el documento
        navigate('/en-espera');
      }
    } catch (err) {
      console.error(err);
      let errorMsg = 'Error al iniciar sesión con Microsoft.';
      if (err.code === 'auth/popup-closed-by-user') {
        errorMsg = 'La ventana de inicio de sesión fue cerrada.';
      } else if (err.code === 'auth/popup-blocked') {
        errorMsg = 'El navegador bloqueó la ventana emergente de inicio de sesión.';
      }
      setError(errorMsg);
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
      backgroundColor: 'var(--color-bg-base)', // Fondo negro puro para un look premium oscuro
      backgroundImage: 'radial-gradient(circle at 10% 20%, rgba(229, 9, 20, 0.08) 0%, transparent 40%)',
      padding: '1rem',
      color: 'var(--color-text-main)'
    }}>
      <div className="animate-fade-in" style={{ width: '100%', maxWidth: '440px' }}>
        
        {/* Logo / Branding */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ 
            display: 'inline-flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            width: '60px', 
            height: '60px', 
            borderRadius: '16px', 
            backgroundColor: 'rgba(229, 9, 20, 0.1)', 
            border: '1px solid rgba(229, 9, 20, 0.3)',
            color: 'var(--color-primary)',
            marginBottom: '1rem'
          }}>
            <PackageSearch size={32} />
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.025em', marginBottom: '0.5rem', color: 'var(--color-text-main)' }}>
            Portal del Gestor
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
            Ingresa para gestionar solicitudes en tiempo real.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div style={{ 
            padding: '1rem', 
            backgroundColor: 'rgba(229, 9, 20, 0.15)', 
            border: '1px solid rgba(229, 9, 20, 0.3)',
            color: '#ff5c5c', 
            borderRadius: 'var(--radius-md)', 
            marginBottom: '1.5rem', 
            display: 'flex', 
            alignItems: 'flex-start', 
            gap: '0.75rem',
            fontSize: '0.875rem'
          }}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>{error}</div>
          </div>
        )}

        {/* Login Card */}
        <div style={{
          backgroundColor: 'var(--color-surface)', // Gris ultra oscuro para la tarjeta
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-xl)',
          padding: '2rem',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 10px 10px -5px rgba(0, 0, 0, 0.4)'
        }}>
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            
            {/* Correo */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Correo Electrónico
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }}>
                  <Mail size={18} />
                </span>
                <input 
                  type="email" 
                  className="form-input" 
                  placeholder="gestor@empresa.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{
                    backgroundColor: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    color: 'var(--color-text-main)',
                    paddingLeft: '40px'
                  }}
                  required 
                  disabled={loading}
                />
              </div>
            </div>

            {/* Contraseña */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Contraseña
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }}>
                  <Lock size={18} />
                </span>
                <input 
                  type="password" 
                  className="form-input" 
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{
                    backgroundColor: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    color: 'var(--color-text-main)',
                    paddingLeft: '40px'
                  }}
                  required 
                  disabled={loading}
                />
              </div>
            </div>

            {/* Submit Button */}
            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ 
                marginTop: '0.5rem', 
                padding: '0.75rem', 
                fontSize: '1rem',
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-text-main)',
                border: 'none',
                width: '100%',
                display: 'flex',
                justifyContent: 'center',
                gap: '0.5rem',
                fontWeight: 600
              }} 
              disabled={loading}
            >
              {loading ? 'Iniciando sesión...' : (
                <>
                  Iniciar Sesión <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div style={{ display: 'flex', alignItems: 'center', margin: '1.5rem 0', gap: '1rem' }}>
            <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--color-border)' }}></div>
            <span style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em' }}>o continuar con</span>
            <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--color-border)' }}></div>
          </div>

          {/* Microsoft Login Button */}
          <button 
            type="button" 
            onClick={handleMicrosoftLogin}
            style={{ 
              padding: '0.75rem', 
              fontSize: '0.95rem',
              backgroundColor: 'var(--color-surface)',
              color: 'var(--color-text-main)',
              border: '1px solid var(--color-border)',
              width: '100%',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
              borderRadius: 'var(--radius-md)',
              transition: 'background-color 0.2s, border-color 0.2s'
            }} 
            onMouseOver={(e) => { e.currentTarget.style.backgroundColor = 'var(--color-surface-hover)'; e.currentTarget.style.borderColor = 'var(--color-border)'; }}
            onMouseOut={(e) => { e.currentTarget.style.backgroundColor = 'var(--color-surface)'; e.currentTarget.style.borderColor = 'var(--color-border)'; }}
            disabled={loading}
          >
            <svg width="18" height="18" viewBox="0 0 23 23" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
              <rect x="0" y="0" width="10.5" height="10.5" fill="#F25022"/>
              <rect x="11.5" y="0" width="10.5" height="10.5" fill="#7FBA00"/>
              <rect x="0" y="11.5" width="10.5" height="10.5" fill="#00A4EF"/>
              <rect x="11.5" y="11.5" width="10.5" height="10.5" fill="#FFB900"/>
            </svg>
            <span>{loading ? 'Cargando...' : 'Iniciar Sesión con Microsoft'}</span>
          </button>

        </div>

      </div>
    </div>
  );
};

export default Login;
