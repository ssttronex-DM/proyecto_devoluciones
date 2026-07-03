# Spec 03: Bandeja de solicitudes para gestores

## Objetivo
Brindar a los gestores del sistema una vista operativa centralizada, protegida y en tiempo real para visualizar, buscar y filtrar las solicitudes de devoluciones registradas.

## Alcance
- Autenticación previa para el acceso a la bandeja.
- Contadores métricos de control en la parte superior.
- Listado general cronológico con paginación o scroll infinito.
- Controles de búsqueda de texto rápido y filtros avanzados.

## Requisitos funcionales
1. **Métricas de Control (Dashboard):**
   - **Pendientes:** Suma de solicitudes en estado `PENDIENTE`.
   - **En Revisión:** Suma de solicitudes en estado `EN_REVISION`.
   - **Resueltas:** Métrica agregada que suma las solicitudes en estados `APROBADA`, `RECHAZADA` y `FINALIZADA`.
2. **Listado de Solicitudes (Tabla):**
   - Debe listar los registros de forma cronológica descendente (más recientes primero).
   - Columnas requeridas: Número de seguimiento, Fecha de registro, Razón social, NIT/Cédula, Cantidad de productos (N° de ítems del array `productos`), Estado actual.
3. **Búsqueda y Filtros:**
   - Barra de búsqueda rápida: Busca coincidencias exactas o parciales por Número de seguimiento, NIT/Cédula o Razón social.
   - Filtros avanzados: Por Estado (`PENDIENTE`, `EN_REVISION`, etc.), Rango de fechas de creación, y Causa de devolución (si al menos uno de los productos de la devolución coincide con la causa seleccionada).
4. **Sincronización en tiempo real:**
   - La vista debe actualizar de manera automática los contadores y las filas de la tabla cuando haya nuevos registros o se edite un estado, utilizando listeners activos de Firestore (`onSnapshot`).

## Criterios de aceptación
- **CA1 (Acceso Protegido):** Si un usuario no autenticado intenta ingresar a `/dashboard`, el sistema lo redirige al login de forma automática.
- **CA2 (Métricas Coherentes):** Los contadores de métricas en pantalla representan fielmente la cantidad real de registros correspondientes en Firestore.
- **CA3 (Filtros y Búsqueda):** La tabla responde de forma instantánea a los filtros aplicados por el gestor sin alterar los contadores generales del dashboard.

## Dependencias
- Firebase Authentication (Verificación de token y rol `GESTOR` o `ADMINISTRADOR`)
- Firestore SDK (Consultas indexadas en tiempo real para el listado)
- Componente UI de Dashboard y Tabla de Datos
