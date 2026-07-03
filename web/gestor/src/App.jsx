import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import DetalleGestion from './pages/DetalleGestion';
import Login from './pages/Login';
import EnEspera from './pages/EnEspera';
import AdminUsuarios from './pages/AdminUsuarios';
import { AuthProvider } from './auth/AuthProvider';
import { AuthGuard } from './auth/AuthGuard';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Rutas Públicas / Sin Autenticación */}
          <Route path="/login" element={<Login />} />
          <Route path="/en-espera" element={<EnEspera />} />

          {/* Rutas Protegidas (Gestor o Administrador) */}
          <Route 
            path="/dashboard" 
            element={
              <AuthGuard>
                <Dashboard />
              </AuthGuard>
            } 
          />
          <Route 
            path="/devolucion/:id" 
            element={
              <AuthGuard>
                <DetalleGestion />
              </AuthGuard>
            } 
          />

          {/* Rutas de Administración */}
          <Route 
            path="/admin/usuarios" 
            element={
              <AuthGuard requireAdmin={true}>
                <AdminUsuarios />
              </AuthGuard>
            } 
          />

          {/* Redirect to dashboard by default */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          {/* Catch all for 404 in this portal */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
