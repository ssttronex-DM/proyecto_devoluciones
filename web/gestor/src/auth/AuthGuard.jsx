import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthProvider';

export const AuthGuard = ({ children, requireAdmin = false }) => {
  const { currentUser, userRole, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-500">Cargando...</div>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (userRole === 'PENDIENTE') {
    return <Navigate to="/en-espera" replace />;
  }

  if (requireAdmin && userRole !== 'ADMINISTRADOR') {
    return <Navigate to="/dashboard" replace />;
  }

  if (userRole === 'GESTOR' || userRole === 'ADMINISTRADOR') {
    return children;
  }

  // Fallback si no tiene un rol válido conocido
  return <Navigate to="/login" replace />;
};
