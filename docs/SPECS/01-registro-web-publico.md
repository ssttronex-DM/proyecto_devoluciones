# Spec 01: Registro de devolución desde el portal público

## Objetivo
Permitir que un cliente registre una devolución de múltiples productos asociados a una sola factura sin autenticación, desde una interfaz responsiva y mobile-friendly.

## Alcance
- Pantalla inicial con dos opciones principales: "Registrar devolución" y "Consultar estado".
- Formulario de datos básicos del cliente y del responsable del caso.
- Carga de archivo de factura de compra (único por solicitud).
- Sección dinámica para agregar de 1 a N productos a devolver en la misma solicitud.
- Carga de fotos de soporte individuales por cada producto.
- Confirmación con generación inmediata de número de seguimiento.

## Requisitos funcionales
1. **Datos de solicitud (Cabecera):**
   - Campos del cliente obligatorios: NIT/Cédula, Razón Social, Nombre del Responsable, Teléfono de Contacto, Correo Electrónico.
   - Carga de factura de compra (PDF, JPG, PNG) limitada a un archivo de máx. 5MB.
2. **Sección Dinámica de Productos (Detalle):**
   - Capacidad de añadir dinámicamente filas o tarjetas de productos.
   - Por cada producto, campos obligatorios: Código de Producto, Serial, Causa de Devolución (seleccionable de enums), Descripción de la Novedad.
   - Carga de fotos de evidencia específicas para el producto (mínimo 1 foto, máximo 3 fotos, en formato JPG o PNG, máximo 3MB por archivo).
   - Acciones para editar y eliminar ítems cargados en la lista temporal antes de enviar.
3. **Validaciones y Usabilidad:**
   - Validación en tiempo real de campos vacíos, correo y tamaño de archivos.
   - Mensajes de error contextuales al intentar enviar un formulario sin productos cargados.
   - Tooltips interactivos con instrucciones de dónde encontrar el código de producto y el serial.
4. **Respuesta del Servidor:**
   - Envío asíncrono que bloquea la interfaz con un loader.
   - En caso de éxito, despliega pantalla de éxito con el número de seguimiento generado en formato `DEV-YYYYMM-XXXX` (generado por Cloud Functions).

## Criterios de aceptación
- **CA1 (Envío Exitoso):** Si los datos de cabecera son válidos, la factura se cargó correctamente y hay al menos 1 producto con sus respectivas fotos válidas, el sistema guarda la solicitud, inicia el estado en `PENDIENTE` y muestra el número de seguimiento.
- **CA2 (Envío Fallido):** Si el formulario no tiene productos, si falta algún campo obligatorio, o si el peso de algún adjunto supera el límite, el sistema resalta los errores visuales y detiene el envío.
- **CA3 (Usabilidad):** El usuario final puede previsualizar las miniaturas de las fotos y de la factura antes de hacer clic en enviar.

## Dependencias
- Firestore (Colección `devoluciones`)
- Cloud Storage (Carpetas `facturas/` y `evidencias/`)
- Cloud Functions (Procesamiento de creación y asignación de tracking ID)
