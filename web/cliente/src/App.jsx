import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from '@devoluciones/compartido/componentes/LayoutBase';
import Home from './pages/Home';
import Registro from './pages/Registro';
import Success from './pages/Success';
import Estado from './pages/Estado';

import { GoogleReCaptchaProvider } from 'react-google-recaptcha-v3';

function App() {
  // Using a Vite environment variable for the site key
  const recaptchaKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY || 'dummy_site_key_for_dev';

  return (
    <GoogleReCaptchaProvider reCaptchaKey={recaptchaKey}>
      <BrowserRouter>
        <Routes>
          {/* Public Portal */}
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="registro" element={<Registro />} />
            <Route path="estado" element={<Estado />} />
            <Route path="exito" element={<Success />} />
          </Route>

          {/* Catch all redirect to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </GoogleReCaptchaProvider>
  );
}

export default App;
