# Spec 08: Automatización de emails por cambios de estado

## Objetivo
Automatizar el envío de notificaciones por correo electrónico a los clientes cuando su solicitud de devolución cambie de estado, asegurando una comunicación oportuna y transparente durante todo el proceso.

## Alcance
- Trigger de Firestore sobre la colección `/devoluciones`.
- Lógica de filtrado para detectar cambios específicos en el campo `estado`.
- Integración con la extensión "Trigger Email" de Firebase mediante la escritura en la colección `mail`.
- Generación de contenido dinámico (HTML) basado en el estado y los datos de la devolución.

## Requisitos Técnicos

### 1. Trigger de Firestore
- **Función:** `onUpdateDevolucionEmail` (Centralizada en `services/notificaciones` o Cloud Functions).
- **Ruta:** `/devoluciones/{devolucionId}`.
- **Evento:** `onUpdate`.

### 2. Lógica de Filtrado y Ejecución
Para evitar envíos innecesarios, la función debe:
- Comparar el valor de `estado` previo (`change.before.data().estado`) con el nuevo valor (`change.after.data().estado`).
- Ejecutar la lógica de escritura en la colección `mail` **solo si el estado ha cambiado**.
- Validar que el campo `correo_responsable` exista y sea un correo válido.

### 3. Escritura en Colección `mail`
El servicio debe escribir un documento en la colección `mail` con la estructura requerida por la extensión de Firebase:
- **`to`**: `[correo_responsable]` (extraído del documento de la devolución).
- **`message`**: Objeto con:
    - **`subject`**: `"Actualización de tu Devolución - ${numero_seguimiento}"`.
    - **`html`**: Contenido generado dinámicamente según el nuevo estado.

### 4. Resiliencia y Contenido Detallado
- **Estados Finales ('APROBADA', 'RECHAZADA', 'FINALIZADA', etc.):** Si el nuevo estado corresponde a un estado final, el cuerpo del correo debe incluir obligatoriamente un resumen detallado del diagnóstico técnico.
- **Extracción de Diagnóstico:** El sistema debe priorizar la extracción del informe desde el campo `informe_diagnostico` del documento. Si este no existe, utilizará como respaldo el comentario de la última entrada del array `historial`.

## Ejemplo de Documento en `mail`
```json
{
  "to": "cliente@empresa.com",
  "message": {
    "subject": "Actualización de tu Devolución - DEV-202406-A1B2",
    "html": "<p>Estimado cliente, su devolución ha cambiado al estado: <strong>FINALIZADA</strong>.</p><p><strong>Diagnóstico:</strong> El producto fue reparado satisfactoriamente...</p>"
  }
}
```

## Criterios de Aceptación
- **CA1 (Filtro de Estado):** El sistema no genera documentos en la colección `mail` si el cambio en `/devoluciones` no afecta al campo `estado`.
- **CA2 (Integridad de Datos):** El asunto del correo siempre contiene el `numero_seguimiento` real de la devolución.
- **CA3 (Diagnóstico Completo):** Si el estado es final (ej. 'APROBADA' o 'RECHAZADA'), el usuario recibe el detalle del diagnóstico técnico en el cuerpo del mensaje, extraído preferentemente de `informe_diagnostico`.
- **CA4 (Escalabilidad):** El uso de la colección `mail` garantiza que el envío de correos sea gestionado por la extensión oficial, delegando la resiliencia de transporte (reintentos, cuotas) a Firebase.

## Dependencias
- **Firebase Trigger Email Extension:** Configurada previamente (Spec 05).
- **Firestore Admin SDK:** Para escuchar cambios y escribir en la colección `mail`.
