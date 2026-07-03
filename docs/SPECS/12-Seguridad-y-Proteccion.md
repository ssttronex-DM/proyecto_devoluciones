# SPEC 12: Seguridad y Protección (Firestore)

Este documento define las políticas y reglas estrictas de seguridad aplicadas a la base de datos Firestore, siguiendo un modelo de Zero-Trust y mitigación de vectores de ataque comunes.

## 1. Protección de Roles (Privilege Escalation)

Para evitar la escalada de privilegios (donde un usuario normal podría asignarse a sí mismo el rol de `GESTOR` o `ADMINISTRADOR`), se implementan reglas estrictas de actualización en la colección de `usuarios`.

*   **Regla de Actualización:**
    Se garantiza que el rol enviado en el request coincida obligatoriamente con el rol que ya existe en la base de datos.
    ```javascript
    allow update: if request.auth.uid == userId && request.resource.data.rol == resource.data.rol;
    ```

## 2. Seguridad en Devoluciones (Authority Source)

El portal de devoluciones tiene un requisito de acceso público para que clientes no autenticados puedan generar y consultar solicitudes de garantía. Para lograr esto de forma segura sin abrir la base de datos a escrituras maliciosas, se implementa una arquitectura basada en Cloud Functions.

*   **Creación Centralizada vía Cloud Functions (`allow create: if false`)**:
    *   La creación de registros de devolución directa desde el frontend está estrictamente bloqueada en `firestore.rules`.
    *   **Mitigación Activa:** El frontend recolecta la información y obtiene un token de seguridad usando **reCAPTCHA v3**. Ambos se envían a la Cloud Function `registrarDevolucion`.
    *   La función verifica el token contra la API de Google, validando el score (debe ser mayor a 0.5).
    *   Si es válido, la función inyecta los datos usando el Admin SDK (bypasseando las reglas de seguridad), añadiendo además timestamps del servidor y campos de auditoría.
*   **Lectura Pública (`allow get: if true`)**:
    *   Se permite que los usuarios consulten el estado de su devolución usando el ID de la misma.
    *   **Mitigación Crítica:** El ID del documento (`devolucionId`) **NUNCA** debe ser secuencial o predecible. Firebase automáticamente genera IDs como hash criptográficamente seguros. Esto actúa como un token de portador (bearer token) para la lectura de la devolución. Sin el ID exacto, nadie puede acceder al documento. El listado masivo de documentos (`list`) está restringido.

## 3. Prevención de Denegación de Servicio (DoS) y Validación de Datos

Firestore cobra por lectura/escritura y almacenamiento. Para evitar que un actor malintencionado suba payloads gigantes (Resource Exhaustion/DoS) o envíe datos con formatos inválidos, se aplican validaciones estrictas a nivel del backend.

*   **Schema Validation Estricto (Zod):**
    *   Antes de interactuar con Firestore, la Cloud Function `registrarDevolucion` valida toda la estructura del body usando `Zod`.
    *   Cada campo crítico es validado por su tipo, existencia obligatoria y límites de tamaño (ej. strings con `max(1000)` caracteres).
    *   Cualquier petición que no cumpla exactamente con el schema es rechazada inmediatamente con un error de argumento inválido, protegiendo así la integridad de la base de datos.
*   **Auditoría (Cloud Logging):**
    *   Los intentos fallidos de reCAPTCHA y las validaciones de Zod se registran usando `firebase-functions/logger` para detectar posibles ataques automatizados y bots.
