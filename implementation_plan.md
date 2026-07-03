# Estandarización de Causas de Devolución

Este plan detalla la unificación de los motivos de devolución en una única fuente de verdad y la actualización de los componentes del cliente y del gestor para reflejar este cambio, utilizando un patrón de agrupación lógica en el dashboard.

## Cambios Propuestos

### Componente Compartido

#### [NEW] [constantes.js](file:///c:/Dev/proyecto_devoluciones/web/compartido/nucleo/constantes.js)
- Definir la constante `CAUSAS_DEVOLUCION` con los 6 valores requeridos.
- Definir el mapa de agrupación lógica `GRUPOS_CAUSAS` para el filtro del gestor.

### Formulario Cliente

#### [MODIFY] [Registro.jsx](file:///c:/Dev/proyecto_devoluciones/web/cliente/src/pages/Registro.jsx)
- Importar `CAUSAS_DEVOLUCION` desde el núcleo compartido.
- Reemplazar la constante local `CAUSAS` por la importada.

### Dashboard Gestor

#### [MODIFY] [Dashboard.jsx](file:///c:/Dev/proyecto_devoluciones/web/gestor/src/pages/Dashboard.jsx)
- Importar `CAUSAS_DEVOLUCION` y `GRUPOS_CAUSAS` desde el núcleo compartido.
- Actualizar el filtro de causas en la UI para mostrar los 6 grupos definidos.
- Refactorizar la lógica de filtrado para que, al seleccionar un grupo, se incluyan todos los valores (nuevos y antiguos) que pertenecen a ese grupo lógico.

## Verificación

### Pruebas Manuales
- Verificar que el formulario de cliente solo muestre las 6 nuevas opciones.
- Registrar una devolución con una de las nuevas opciones y verificar que aparezca correctamente en el dashboard.
- Probar el filtro del dashboard seleccionando un grupo y confirmando que muestra registros tanto con el nuevo nombre como con el valor anterior (si existe en la DB).
