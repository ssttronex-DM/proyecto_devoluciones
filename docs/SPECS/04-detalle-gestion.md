# Spec 04: Detalle y gestión de una devolución

## Objetivo
Permitir al gestor revisar de manera minuciosa la solicitud de devolución completa, inspeccionar las pruebas de factura y las evidencias fotográficas por cada producto, y actualizar el estado global del caso registrando la justificación en el historial.

## Alcance
- Visualización estructurada de la información general de la solicitud (cliente y factura).
- Listado y visor individualizado de cada producto devuelto con su descripción y evidencias visuales.
- Panel de edición para: comentarios internos, informe de diagnóstico e historial.
- Selector de estado global con flujo de validación.

## Requisitos funcionales
1. **Cabecera de Solicitud:**
   - Despliega información del cliente y enlace de descarga o visualización incrustada para la factura de compra (`factura_url`).
2. **Visor de Ítems de Productos:**
   - Muestra una grilla o lista de los productos devueltos. Por cada ítem despliega: Código, Serial, Motivo declarado y Descripción de la novedad.
   - Incluye una galería de evidencias fotográficas (`fotos` asociadas a ese producto específico). El gestor debe poder ampliar cada imagen en una vista de pantalla completa (lightbox).
3. **Gestión Operativa (Campos editables):**
   - **Comentarios internos (Gestor):** Área de texto libre para notas del equipo operativo (campo privado `comentarios_gestor`).
   - **Informe de diagnóstico:** Campo de texto estructurado para el reporte técnico de la revisión física (`informe_diagnostico`).
4. **Transición de Estados y Historial:**
   - Selector del estado global (`PENDIENTE`, `EN_REVISION`, `APROBADA`, `RECHAZADA`, `FINALIZADA`).
   - Al cambiar el estado, es **obligatorio** que el gestor ingrese un "Comentario público de actualización".
   - Al guardar, se debe insertar un nuevo objeto en el array `historial` del documento Firestore, registrando el nuevo estado, la fecha, el comentario público redactado y el ID del gestor que realiza la acción.

## Criterios de aceptación
- **CA1 (Visor de Evidencia por Producto):** El gestor puede identificar con precisión qué evidencias fotográficas corresponden a cada uno de los productos sin mezcla ni ambigüedad visual.
- **CA2 (Actualización de Historial):** Al cambiar de estado (ej: de `EN_REVISION` a `APROBADA`), el sistema valida que se haya escrito el comentario explicativo. Tras guardar, el estado se actualiza en el dashboard y el comentario queda visible en el historial del cliente inmediatamente.
- **CA3 (Privacidad de Comentarios Internos):** Los comentarios en el campo `comentarios_gestor` nunca se exponen al cliente en el portal público de consulta.

## Dependencias
- Firestore (Transacciones e inserciones en el array `historial`)
- Cloud Storage (Lectura de adjuntos y firmas temporales si el bucket es privado)
- UI de detalle operativo con componentes lightbox y editores de texto
