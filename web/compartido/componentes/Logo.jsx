import React from 'react';

// Importar los SVGs como rutas o componentes si se usa Vite/Webpack.
// Como estamos en un monorepo Vite, se asume que las rutas de assets funcionan si se importan o se referencian.
// Es buena práctica importarlos para que el bundler los maneje.
import logoRojo from '../assets/logo/Logo TRONEX Rojo.svg';
import logoBlanco from '../assets/logo/Logo-TRONEXBlanco.svg';
import logoNegro from '../assets/logo/Logo-tronex-negro.svg';

const variants = {
  rojo: logoRojo,
  blanco: logoBlanco,
  negro: logoNegro,
};

const Logo = ({ variant = 'rojo', width, height, className = '' }) => {
  const src = variants[variant] || variants.rojo;

  return (
    <img 
      src={src} 
      alt={`Logo TRONEX ${variant}`} 
      width={width} 
      height={height} 
      className={`logo-tronex ${className}`} 
      style={{
        display: 'inline-block',
        minWidth: '80px', // SPEC 09: Tamaño Mínimo
        padding: '0.25rem', // SPEC 09: Zona de Protección (Aproximación)
      }}
    />
  );
};

export default Logo;
