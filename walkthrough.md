# Walkthrough - Estandarización de Causas de Devolución

Se ha implementado la estandarización del modelo de datos para las causas de devolución, asegurando una única fuente de verdad y permitiendo la compatibilidad con datos históricos mediante agrupación lógica.

## Cambios Realizados

### 1. Fuente de Verdad Unificada
- Se actualizó [constantes.js](file:///c:/Dev/proyecto_devoluciones/web/compartido/nucleo/constantes.js) para separar los valores del cliente de los grupos del gestor.
- **Valores Cliente**: 6 causas específicas (Pedido Incompleto, Daño aparente, etc.).
- **Grupos Gestor**: Categorización lógica en **CALIDAD** y **COMERCIAL**.
- Se implementó el helper `getNombreGrupo` para mapear cualquier valor (nuevo o histórico) a estos dos grandes grupos.

### 2. Actualización del Formulario Cliente
- El archivo [Registro.jsx](file:///c:/Dev/proyecto_devoluciones/web/cliente/src/pages/Registro.jsx) muestra los 6 valores específicos requeridos para la captura de datos.

### 3. Refactorización del Filtro del Gestor (Agrupación Lógica)
- El [Dashboard.jsx](file:///c:/Dev/proyecto_devoluciones/web/gestor/src/pages/Dashboard.jsx) ahora muestra **CALIDAD** y **COMERCIAL** en el filtro de causas para una gestión de alto nivel.
- Al seleccionar un grupo, se filtran todos los registros cuyos productos tengan causas pertenecientes a ese grupo lógico.
- **Visualización Detallada**: En el [DetalleGestion.jsx](file:///c:/Dev/proyecto_devoluciones/web/gestor/src/pages/DetalleGestion.jsx), la sección de "Productos a Auditar" mantiene la **causa real** (ej. "Pedido Incompleto") para permitir una inspección precisa por parte del gestor.

## Verificación

- **Unificación**: Los archivos ahora dependen de `@devoluciones/compartido/nucleo/constantes`.
- **Formulario**: Se verificó visualmente (en el código) que las opciones del select coinciden con el requerimiento.
- **Filtro**: La lógica de `valoresPermitidos` garantiza que el filtro sea inclusivo para datos antiguos.
