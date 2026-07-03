# Spec 06: Seguridad, reglas de acceso y calidad de datos

## Objetivo
Establecer las políticas de seguridad y validación de datos para garantizar la integridad de las devoluciones, proteger la información confidencial de clientes (facturas y fotos) y restringir los accesos administrativos del portal gestor.

## Alcance
- Reglas de seguridad de Firestore (`firestore.rules`).
- Reglas de seguridad de Cloud Storage (`storage.rules`).
- Esquema de validación para colecciones y adjuntos.

## Requisitos funcionales
1. **Reglas de Seguridad de Firestore (`firestore.rules`):**
   - **Colección `devoluciones`:**
     * `create`: Permitido públicamente (sin autenticación). Validación requerida: el campo `estado` debe inicializarse obligatoriamente como `"PENDIENTE"`, y los datos deben contener la estructura mínima requerida.
     * `read`: **Denegado para usuarios no autenticados (`allow read: if false`)**. Esto fuerza a que la consulta pública se realice exclusivamente por la Cloud Function sanitizada (`consultarDevolucionPublica`).
     * `update`: Permitido únicamente a usuarios autenticados cuyo UID exista en la colección `usuarios` con rol `GESTOR` o `ADMINISTRADOR`.
     * `delete`: **Bloqueado para todos los usuarios** (las devoluciones no se eliminan física ni lógicamente por auditoría).
   - **Colección `usuarios`:**
     * `read`: Permitido únicamente al usuario propietario de su UID (`request.auth.uid == uid`).
     * `write`: Permitido únicamente a usuarios con rol `ADMINISTRADOR`.
2. **Reglas de Cloud Storage (`storage.rules`):**
   - **Ruta `/facturas/{devolucionId}/{fileName}`:**
     * `write`: Permitido de forma pública (para subida en el formulario). Debe validarse que el tipo de archivo coincida con `image/*` o `application/pdf` y que el tamaño sea menor o igual a 5MB.
     * `read`: Permitido únicamente a gestores autenticados.
   - **Ruta `/evidencias/{devolucionId}/{productId}/{fileName}`:**
     * `write`: Permitido públicamente. Debe validarse formato de imagen (`image/jpeg`, `image/png`) y tamaño de archivo menor a 3MB.
     * `read`: Permitido únicamente a gestores autenticados.
3. **Calidad y Validación del Array de Productos:**
   - La base de datos no aceptará registros de devoluciones cuyo campo `productos` esté vacío, no sea un Array, o contenga más de 50 ítems.
   - Se validará que cada objeto del array `productos` cumpla con el formato de enums autorizado para `causa_devolucion`.

## Criterios de aceptación
- **CA1 (Bloqueo de Consultas Masivas):** Un script externo que intente descargar documentos directos desde Firestore sin token de gestor recibe un error `PERMISSION_DENIED`.
- **CA2 (Protección de Adjuntos):** Intentar acceder a una URL directa de Cloud Storage de una factura sin sesión activa de gestor resulta en un error HTTP 403.
- **CA3 (Integración con Trigger Backend):** El sistema rechaza cualquier inserción en Firestore que contenga un estado inicial diferente a `PENDIENTE` o que no contenga al menos 1 producto en su lista.

## Dependencias
- Firestore Security Rules
- Cloud Storage Security Rules
- Firebase Auth Claims (para validación de rol de gestores)
