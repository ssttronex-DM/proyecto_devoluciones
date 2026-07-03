# SPEC 09 - Identidad Visual y Estrategia de Branding

## 1. Propósito
Definir las directrices para la correcta aplicación de la identidad visual de la marca (TRONEX) en el monorepo del proyecto de devoluciones. Esto incluye el uso correcto de las variantes del logo, paletas de colores asociadas y su implementación a nivel de componentes.

## 2. Componente Principal (`Logo.jsx`)
La representación gráfica de la marca se realizará a través del componente centralizado `Logo.jsx`, ubicado en `@devoluciones/compartido`. 

### 2.1. Variantes Disponibles
- **Rojo (`rojo`)**: Variante principal. Debe utilizarse sobre fondos blancos o muy claros.
- **Blanco (`blanco`)**: Variante monocromática clara. Obligatoria sobre fondos oscuros o fotográficos de alto contraste.
- **Negro (`negro`)**: Variante monocromática oscura. Para usos donde el rojo no ofrezca suficiente contraste o en impresiones.

### 2.2. Reglas de Uso
- **Espaciado (Zona de Protección)**: El logo debe conservar siempre un área libre de elementos visuales a su alrededor. Se recomienda un padding mínimo equivalente a la altura de la letra "T" del logo.
- **Tamaño Mínimo**: Para garantizar legibilidad, el logo no debe reproducirse a un ancho menor a 80px en pantallas digitales.
- **Alineación**: En las cabeceras (headers), el logo debe estar alineado verticalmente al centro.

## 3. Implementación en Interfaces
Todos los portales (`web/cliente`, `web/gestor`) deben consumir el componente base `LayoutBase.jsx` desde `@devoluciones/compartido`, el cual ya implementa correctamente el componente `Logo`. 
Está estrictamente **prohibida** la duplicación de Layouts o la importación de assets del logo directamente en los portales cliente/gestor.

## 4. Implementación en Comunicaciones (Emails)
Debido a las restricciones de los clientes de correo tradicionales para renderizar gráficos SVG:
- Los correos electrónicos transaccionales consumirán versiones **PNG** del logo.
- Estas imágenes estarán servidas desde una URL pública a través de Firebase Hosting.
- Dependiendo del fondo del correo, se inyectará dinámicamente la etiqueta `<img>` apuntando a la variante PNG apropiada (ej. `logo-tronex-blanco.png` para encabezados oscuros).

## 5. Ubicación de Assets
Todos los assets crudos (SVG) deben residir en:
`web/compartido/assets/logo/`
