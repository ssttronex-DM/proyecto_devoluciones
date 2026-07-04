import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  OAuthProvider, 
  signOut 
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@devoluciones/compartido/nucleo/firebase';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);

  const validateDomain = (email) => {
    if (!email) return false;
    const domain = email.split('@')[1]?.toLowerCase();
    return domain === 'tronex.com' || domain === 'gsuite.tronex.com';
  };

  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const result = await signInWithPopup(auth, provider);
    
    if (!validateDomain(result.user.email)) {
      await signOut(auth);
      throw new Error('Acceso denegado: Solo cuentas corporativas TRONEX son permitidas.');
    }
    return result.user;
  };

  const loginWithMicrosoft = async () => {
    const provider = new OAuthProvider('microsoft.com');
    const tenantId = import.meta.env.VITE_MICROSOFT_TENANT_ID;
    
    provider.setCustomParameters({
      prompt: 'select_account',
      ...(tenantId ? { tenant: tenantId } : {})
    });

    const result = await signInWithPopup(auth, provider);
    
    if (!validateDomain(result.user.email)) {
      await signOut(auth);
      throw new Error('Acceso denegado: Solo cuentas corporativas TRONEX son permitidas.');
    }
    return result.user;
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Validación de dominio extra por seguridad en el cambio de estado
        if (!validateDomain(user.email)) {
          await signOut(auth);
          setCurrentUser(null);
          setUserRole(null);
          setLoading(false);
          return;
        }

        try {
          const userDocRef = doc(db, 'usuarios', user.uid);
          const userDoc = await getDoc(userDocRef);

          if (userDoc.exists()) {
            setUserRole(userDoc.data().rol);
          } else {
            await setDoc(userDocRef, {
              email: user.email,
              rol: 'PENDIENTE',
              fechaCreacion: new Date().toISOString()
            });
            setUserRole('PENDIENTE');
          }
        } catch (error) {
          console.error("Error al obtener o crear el rol del usuario:", error);
          setUserRole(null);
        }
        setCurrentUser(user);
      } else {
        setCurrentUser(null);
        setUserRole(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    userRole,
    loading,
    loginWithGoogle,
    loginWithMicrosoft,
    logout: () => signOut(auth)
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
