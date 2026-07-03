# Spec 05: Servicios backend y notificaciones

## Objetivo
Implementar las Cloud Functions y el servicio de correo transaccional que procesan la lógica del negocio tras bambalinas, asegurando la generación automatizada de claves, el envío de notificaciones y la seguridad de las consultas públicas.

## Alcance
- Cloud Function en trigger de creación (`onCreateDevolucion`).
- Cloud Function en trigger de actualización (`onUpdateDevolucion`).
- Cloud Function Callable para consultas públicas seguras (`consultarDevolucionPublica`).
- Integración con el proveedor de Email transaccional (ej: SendGrid, Mailgun o Firebase Extension Trigger Email).

## Requisitos funcionales
1. **Trigger de Creación (`onCreateDevolucion`):**
   - Se ejecuta automáticamente tras insertarse un documento en la colección `devoluciones`.
   - **Generación de ID:** Crea un identificador de seguimiento único con el formato `DEV-YYYYMM-XXXX` (donde `YYYYMM` representa el año y mes actual, y `XXXX` es un código alfanumérico aleatorio de 4 caracteres o un consecutivo único).
   - **Historial Inicial:** Inicializa el campo `historial` con su primer registro:
     `[{ estado: "PENDIENTE", fecha: Timestamp, comentario: "Solicitud registrada por el cliente.", actualizado_por: "cliente" }]`.
   - **Notificación:** Envía un correo electrónico al `correo_responsable` del cliente conteniendo:
     * Nombre del responsable y Razón Social.
     * Número de seguimiento generado.
     * Listado con los códigos de los productos a devolver.
     * Enlace directo para consultar el estado en tiempo real.
2. **Trigger de Actualización (`onUpdateDevolucion`):**
   - Se ejecuta al modificarse un documento existente en `devoluciones`.
   - Si se detecta un cambio en el campo `estado`, la función recopila el último comentario agregado en el array `historial` y envía un correo de actualización al cliente.
   - Ejemplo: Si pasa a `APROBADA`, envía un correo notificando la aprobación e indicando los pasos siguientes (instrucciones de envío físico, etc.).
3. **Función Callable de Consulta (`consultarDevolucionPublica`):**
   - Recibe como parámetros: `numero_seguimiento` OR (`nit_cedula` + `correo_responsable`).
   - Busca en Firestore la coincidencia. Si no coincide, retorna un error descriptivo genérico.
   - Si coincide, realiza un filtrado (sanitización) del objeto antes de retornarlo al cliente:
     * **Elimina:** `factura_url`, `comentarios_gestor`, y los arrays de `fotos` dentro de cada elemento de `productos`.
     * **Enmascara:** Parcialmente la Razón Social y el NIT para proteger la privacidad (ej: `Distri****** SAS`).
     * **Conserva:** Número de seguimiento, estado actual, lista de productos (solo código y causa de devolución) y el array de `historial`.

## Criterios de aceptación
- **CA1 (Generación Única):** Cada devolución insertada recibe de forma asíncrona y en menos de 5 segundos su identificador de seguimiento único.
- **CA2 (Notificación en Transición):** El cliente recibe un correo cada vez que el gestor cambia el estado del caso e ingresa la justificación correspondiente en el historial.
- **CA3 (Privacidad Garantizada):** La Callable Function de consulta no expone bajo ninguna circunstancia URLs de descarga de archivos privados a clientes o navegadores web públicos.

## Dependencias
- Firebase Cloud Functions (Node.js SDK)
- Servicio de correo (Firebase Trigger Email Extension o API externa de Email)
- Firestore SDK (Operaciones administrativas / Admin SDK)
