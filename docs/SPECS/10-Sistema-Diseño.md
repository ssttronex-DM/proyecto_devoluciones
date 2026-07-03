# SPEC 10: Sistema de Diseño Corporativo TRONEX

## Objetivo
Establecer un sistema de diseño unificado, accesible y escalable para todos los portales (Gestor y Cliente) del proyecto de devoluciones.

## Tokens Corporativos
Se definen cuatro colores base corporativos que sostienen el sistema:
- **Rojo TRONEX:** `#E02020` (Acción / Primario)
- **Negro TRONEX:** `#171717` (Textos / Estructura)
- **Blanco:** `#FFFFFF` (Superficies / Tarjetas / Navegación)
- **Gris Fondo:** `#F3F4F6` (Fondo Base)

## Regla de Oro (60-30-10)
Para mantener un equilibrio visual coherente con la identidad corporativa, se implementa la siguiente distribución:

### 60% - Cimientos (Fondos y Superficies)
El gris y el blanco dominan el espacio.
- **`--color-bg-base` (`#F3F4F6`)**: Utilizado para el fondo principal de toda la aplicación (`body`, `main`).
- **`--color-surface` (`#FFFFFF`)**: Utilizado para cabeceras (`header`), tarjetas (`.card`), paneles y modales. Separa el contenido del fondo.

### 30% - Estructura (Textos e Iconos)
El contenido debe ser legible y estructurado.
- **`--color-text-main` (`#171717`)**: Texto principal, títulos, párrafos y labels.
- **`--color-text-muted`**: Variantes del negro con menor opacidad para texto secundario o fechas.

### 10% - Acción (Acentos y CTAs)
El color corporativo primario debe guiar al usuario hacia la acción, sin abrumar.
- **`--color-primary` (`#E02020`)**: Call-to-Actions (CTAs), botones principales, enlaces activos, bordes de acento para notificaciones importantes.
- *Regla de Accesibilidad:* Todo botón o área sólida con fondo `--color-primary` debe tener obligatoriamente texto en `--color-surface` (Blanco) y un peso de fuente igual o superior a `600` (Bold/Semi-bold).

## Implementación Técnica
Estos tokens están disponibles como variables CSS en `web/compartido/estilos/global.css`. Ningún componente en el código debe usar colores HEX en línea o hardcodeados para la estructura principal. Todos deben referenciar estas variables de entorno (`var(--color-bg-base)`, etc.).
