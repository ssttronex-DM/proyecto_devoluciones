# Spec 02: Consulta de estado desde el portal público

## Objetivo
Permitir que el cliente consulte el estado actual y el historial de cambios de una devolución sin iniciar sesión de forma segura y privada.

## Alcance
- Búsqueda pública por número de seguimiento.
- Búsqueda alternativa por NIT/Cédula + Correo electrónico del responsable.
- Visualización estructurada del estado actual, lista de productos devueltos y su respectivo historial de eventos públicos.
- Filtrado estricto de información sensible.

## Requisitos funcionales
1. **Filtros de Búsqueda:**
   - Opción A: Buscar por número de seguimiento (`numero_seguimiento`).
   - Opción B: Buscar por `nit_cedula` + `correo_responsable`. Ambos campos deben coincidir exactamente con el documento almacenado para retornar resultados.
2. **Seguridad y Control de Acceso (Privacidad de Datos):**
   - El frontend consumirá una Cloud Function callable (`consultarDevolucionPublica`) que realiza la validación y filtrado en el backend.
   - Está prohibida la lectura directa de la colección `devoluciones` por usuarios públicos vía SDK de Firestore.
   - La respuesta del servidor debe excluir campos sensibles: `factura_url`, enlaces de `fotos` en los productos, y `comentarios_gestor` (notas internas).
3. **Visualización de Resultados:**
   - Si se encuentra la solicitud, se despliega: número de seguimiento, razón social (oculta parcialmente, ej: `Distri****** SAS`), estado actual, lista de productos devueltos (solo códigos y causas) e historial público de transiciones (`fecha`, `estado`, `comentario_publico`).
   - Si no se encuentra, se muestra un mensaje genérico: *"No se encontraron devoluciones asociadas a los criterios ingresados"*.

## Criterios de aceptación
- **CA1 (Búsqueda por Tracking):** Al ingresar un número de seguimiento válido, el sistema despliega el estado actual e historial filtrado.
- **CA2 (Búsqueda por NIT + Correo):** Al ingresar un NIT y el correo del responsable correctos, el sistema retorna la lista de devoluciones asociadas con su estado actual filtrado. Si los datos no coinciden, muestra error genérico.
- **CA3 (Protección de Datos):** El Inspector de red del navegador no debe mostrar URLs de archivos adjuntos (facturas, fotos) ni notas privadas del gestor en las respuestas públicas.

## Dependencias
- Cloud Functions (Callable `consultarDevolucionPublica` con lógica de filtrado)
- Firestore Security Rules (Bloqueo de lecturas anónimas directas)
- UI del buscador público de estados
