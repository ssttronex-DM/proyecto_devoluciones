# SPEC 11: Gestión de Acceso a Nuevos Gestores

## Objetivo
Establecer un flujo seguro y controlado para la autorización de nuevos usuarios gestores en el sistema, asegurando que solo el personal autorizado pueda acceder a la bandeja de gestión de devoluciones.

## Propuesta Técnica

### 1. Estado "PENDIENTE_AUTORIZACION"
Cuando un usuario se loguea en la plataforma por primera vez, el sistema interceptará este evento y creará un registro en la colección/tabla de `usuarios` asignándole por defecto el `rol: 'PENDIENTE'`. Durante este estado, el usuario no tendrá acceso a la bandeja de gestión ni a los datos confidenciales.

**Seguridad en el AuthGuard:** Es crucial evitar que un usuario `PENDIENTE` pueda acceder manualmente a rutas protegidas por URL. El AuthGuard no solo debe verificar si el usuario "está logueado", sino que debe validar explícitamente: `user.rol === 'GESTOR' || user.rol === 'ADMINISTRADOR'`.

### 2. Notificación al Administrador
Inmediatamente después de la creación del usuario en estado "PENDIENTE", se disparará una notificación dirigida al administrador actual del sistema. Esta notificación informará: "El usuario [email] solicita acceso".
- **Canal de Notificación Proactiva:** En lugar de solo depender de un email (que puede perderse), se añadirá una notificación proactiva en el Dashboard del Administrador (por ejemplo, una campana o contador de solicitudes pendientes). Esta alerta visual persistente en el panel garantiza que el acceso no quede bloqueado por olvido.

### 3. Pantalla de Autorización
Se implementará una nueva vista de administración, accesible bajo la ruta `/admin/usuarios`.
- **Visualización:** El administrador podrá visualizar una lista de todos los usuarios con el rol `PENDIENTE`.
- **Acciones:**
  - **Aprobar:** Un botón que actualizará el registro del usuario, cambiando su rol de `PENDIENTE` a `GESTOR`. Esto habilitará su acceso a las funcionalidades del sistema.
  - **Rechazar:** Un botón que eliminará el registro del usuario o lo marcará con un estado denegado, impidiendo definitivamente su acceso a la plataforma.

**Seguridad por Funciones (Backend):** La aprobación (cambio de rol) debe ser una Cloud Function con privilegios de administrador. No se debe permitir que el cliente frontend cambie su propio rol. Se debe verificar siempre el rol del `request.auth.token` en las reglas de Firestore. Las reglas de Firestore deben asegurar que solo un usuario con `rol: 'ADMINISTRADOR'` pueda ejecutar `update` sobre la colección de `usuarios`.
