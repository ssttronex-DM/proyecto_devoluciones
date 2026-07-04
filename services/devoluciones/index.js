const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { onDocumentCreated, onDocumentUpdated } = require("firebase-functions/v2/firestore");
const { defineSecret } = require('firebase-functions/params');
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");
const axios = require('axios');
const { z } = require('zod');

// Ensure app is initialized only once
if (!admin.apps.length) {
  admin.initializeApp();
}
const db = admin.firestore();

// Definir el secreto para reCAPTCHA
const recaptchaSecret = defineSecret('RECAPTCHA_SECRET');

// Schema de validación con Zod para la creación de devoluciones
const DevolucionSchema = z.object({
  cabecera: z.object({
    nit: z.string().min(1, "NIT es requerido").max(50, "NIT demasiado largo"),
    razonSocial: z.string().min(1, "Razón social es requerida").max(200, "Razón social demasiado larga"),
    responsable: z.string().min(1, "Responsable es requerido").max(200).optional(),
    telefono: z.string().min(1, "Teléfono es requerido").max(50).optional(),
    correo: z.string().email("Correo electrónico inválido").max(100, "Correo demasiado largo"),
    ciudad: z.string().optional()
  }),
  factura_url: z.string().url("URL de factura inválida").optional(),
  productos: z.array(z.object({
    codigo: z.string().min(1, "Código de producto es requerido").max(50),
    descripcion: z.string().min(1, "Descripción es requerida").max(200),
    serial_of_the_item_lot: z.string().min(1, "Serial o lote es requerido").max(100),
    causa: z.string().min(1, "Causa es requerida").max(100),
    fotos: z.array(z.string().url("Debe ser una URL válida")).max(3, "Máximo 3 fotos").optional()
  })).min(1, "Debe incluir al menos un producto"),
  observaciones: z.string().max(1000).optional(),
  novedad: z.string().max(1000).optional(),
  recaptchaToken: z.string().min(1, "Token de reCAPTCHA es requerido")
});
exports.DevolucionSchema = DevolucionSchema;

/**
 * Función Callable: registrarDevolucion
 * Registra una devolución validando previamente el token de reCAPTCHA v3.
 */
exports.registrarDevolucion = onCall({ cors: true, secrets: [recaptchaSecret] }, async (request) => {
  try {
    // 1. Validar el esquema de entrada usando Zod
    const validatedData = DevolucionSchema.parse(request.data);

    // 2. Extraer datos y token
    const { recaptchaToken, ...devolucionData } = validatedData;

    // 3. Validar con Google reCAPTCHA
    const secretKey = recaptchaSecret.value();
    const response = await axios.post(
      `https://www.google.com/recaptcha/api/siteverify?secret=${secretKey}&response=${recaptchaToken}`
    );
    
    const recaptchaResult = response.data;

    if (!recaptchaResult.success || recaptchaResult.score < 0.5) {
      // Registrar log de auditoría
      logger.warn('Fallo en validación de reCAPTCHA o score sospechoso', {
        score: recaptchaResult.score,
        success: recaptchaResult.success,
        action: recaptchaResult.action,
        ip: request.rawRequest.ip
      });
      throw new HttpsError('permission-denied', 'Falló la validación de seguridad (reCAPTCHA). Por favor, inténtelo de nuevo.');
    }

    // 4. Escribir documento en Firestore usando Admin SDK (bypassa reglas)
    // Se añade un timestamp del servidor de creación
    const docRef = await db.collection('devoluciones').add({
      ...devolucionData,
      fecha_creacion: admin.firestore.FieldValue.serverTimestamp(),
      estado_actual: 'PENDIENTE',
      origen: 'web_publica'
    });

    return { 
      success: true, 
      id: docRef.id, 
      message: 'Devolución registrada correctamente.' 
    };

  } catch (error) {
    if (error instanceof z.ZodError) {
      logger.warn('Validación fallida de datos de entrada', { errors: error.errors });
      throw new HttpsError('invalid-argument', 'Los datos proporcionados no tienen un formato válido.', error.errors);
    }
    if (error instanceof HttpsError) {
      throw error;
    }
    logger.error('Error interno al registrar devolución', { error: error.message });
    throw new HttpsError('internal', 'Ocurrió un error al procesar la solicitud.');
  }
});

/**
 * Función Callable: consultarDevolucionPublica
 * Permite la búsqueda pública de una devolución mediante:
 * 1. numero_seguimiento
 * 2. nit_cedula + correo_responsable
 * 
 * Sanitiza los datos para no devolver factura_url, fotos, ni comentarios_gestor.
 */
exports.consultarDevolucionPublica = onCall({ cors: true }, async (request) => {
    const data = request.data;
    const { numero_seguimiento, nit_cedula, correo_responsable } = data;

    if (!numero_seguimiento && (!nit_cedula || !correo_responsable)) {
        throw new HttpsError('invalid-argument', 'Debe proporcionar un número de seguimiento o NIT y correo electrónico.');
    }

    try {
        let snapshot;
        const devolucionesRef = db.collection('devoluciones');

        if (numero_seguimiento) {
            snapshot = await devolucionesRef.where('numero_seguimiento', '==', numero_seguimiento).limit(1).get();
        } else {
            snapshot = await devolucionesRef
                .where('cabecera.nit', '==', nit_cedula)
                .where('cabecera.correo', '==', correo_responsable)
                .get();
        }

        if (snapshot.empty) {
            throw new HttpsError('not-found', 'No se encontraron devoluciones asociadas a los criterios ingresados.');
        }

        // Mapear y sanitizar resultados
        const resultados = snapshot.docs.map(doc => {
            const docData = doc.data();
            const cabecera = docData.cabecera || {};
            
            // Enmascarar Razón Social
            let razonSocialMasked = cabecera.razonSocial || '';
            if (razonSocialMasked.length > 6) {
                razonSocialMasked = razonSocialMasked.substring(0, 4) + '******' + razonSocialMasked.slice(-2);
            } else if (razonSocialMasked) {
                razonSocialMasked = '***';
            }

            // Sanitizar productos (remover fotos)
            const productosSanitizados = (docData.productos || []).map(prod => ({
                codigo: prod.codigo,
                serial_of_the_item_lot: prod.serial_of_the_item_lot,
                causa: prod.causa,
                descripcion: prod.descripcion
            }));

            // Sanitizar historial (filtrar solo eventos públicos o comentarios del cliente)
            const historialSanitizado = (docData.historial || []).filter(evento => {
                // Asumimos que eventos con 'comentario_gestor' privado no se exponen si es flag privado
                return !evento.es_privado; 
            }).map(evento => ({
                fecha: evento.fecha,
                estado: evento.estado,
                comentario: evento.comentario_publico || evento.comentario || ''
            }));

            return {
                id: doc.id,
                numero_seguimiento: docData.numero_seguimiento,
                estado_actual: docData.estado_actual,
                fecha_creacion: docData.fecha_creacion,
                cliente: {
                    razonSocial: razonSocialMasked
                },
                productos: productosSanitizados,
                historial: historialSanitizado
            };
        });

        return { success: true, devoluciones: resultados };

    } catch (error) {
        console.error("Error en consultarDevolucionPublica:", error);
        if (error instanceof HttpsError) {
            throw error;
        }
        throw new HttpsError('internal', 'Ocurrió un error al procesar la solicitud.');
    }
});

/**
 * Trigger onCreate: Inicializa el estado, historial y asigna el código de seguimiento único.
 * Utiliza db.runTransaction para garantizar atomicidad y prevenir condiciones de carrera.
 */
exports.onCreateDevolucion = onDocumentCreated("devoluciones/{devolucionId}", async (event) => {
    const snapshot = event.data;
    if (!snapshot) {
        console.log("No se recibieron datos en el trigger onCreateDevolucion");
        return;
    }
    const docData = snapshot.data();
    const docId = snapshot.id;
    const docRef = snapshot.ref;

    // Prevenir bucles de actualización infinita
    if (docData.numero_seguimiento) {
        console.log(`El documento ${docId} ya cuenta con código de seguimiento ${docData.numero_seguimiento}`);
        return;
    }

    try {
        await db.runTransaction(async (transaction) => {
            // Se debe volver a leer el documento dentro de la transacción por si ya fue actualizado
            const docTrans = await transaction.get(docRef);
            if (docTrans.data().numero_seguimiento) {
                return;
            }

            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const prefix = `DEV-${year}${month}-`;
            let trackingCode = null;

            // Intentar generar un código único
            for (let attempt = 0; attempt < 5; attempt++) {
                const randomDigits = String(Math.floor(1000 + Math.random() * 9000));
                const code = prefix + randomDigits;
                
                // Usamos transaction.get para validar unicidad
                const existing = await transaction.get(db.collection('devoluciones').where('numero_seguimiento', '==', code).limit(1));
                if (existing.empty) {
                    trackingCode = code;
                    break;
                }
            }
            if (!trackingCode) trackingCode = prefix + String(Date.now()).slice(-4);

            const nowIso = new Date().toISOString();
            const initialEvent = {
                fecha: nowIso,
                estado: "PENDIENTE",
                comentario: "Solicitud registrada por el cliente.",
                actualizado_por: "cliente"
            };

            transaction.update(docRef, {
                numero_seguimiento: trackingCode,
                estado_actual: "PENDIENTE",
                historial: [initialEvent]
            });

            console.log(`Código de seguimiento ${trackingCode} asignado atómicamente al documento ${docId}`);
        });

    } catch (error) {
        console.error("Error en trigger onCreateDevolucion:", error);
    }
});

/**
 * Función Callable: gestionarAccesoUsuario
 * Permite a un administrador aprobar (rol: GESTOR) o rechazar (denegar/eliminar) a un usuario PENDIENTE.
 */
exports.gestionarAccesoUsuario = onCall({ cors: true }, async (request) => {
    // 1. Verificar si el usuario que llama a la función está autenticado
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'El usuario debe estar autenticado.');
    }

    // 2. Verificar rol de administrador
    // El admin principal puede no tener documento aún, pero su email es ssttronex@gsuite.tronex.com
    const isAdminPrincipal = request.auth.token.email === 'ssttronex@gsuite.tronex.com';
    let isAdminDb = false;

    if (!isAdminPrincipal) {
        const callerDoc = await db.collection('usuarios').doc(request.auth.uid).get();
        if (callerDoc.exists && callerDoc.data().rol === 'ADMINISTRADOR') {
            isAdminDb = true;
        }
    }

    if (!isAdminPrincipal && !isAdminDb) {
        throw new HttpsError('permission-denied', 'No tiene permisos para ejecutar esta acción.');
    }

    // 3. Procesar datos de entrada
    const { targetUserId, action } = request.data;
    if (!targetUserId || !action) {
        throw new HttpsError('invalid-argument', 'Faltan parámetros requeridos (targetUserId, action).');
    }

    if (action !== 'aprobar' && action !== 'rechazar') {
        throw new HttpsError('invalid-argument', 'La acción debe ser aprobar o rechazar.');
    }

    try {
        const targetUserRef = db.collection('usuarios').doc(targetUserId);
        const targetUserDoc = await targetUserRef.get();

        if (!targetUserDoc.exists) {
            throw new HttpsError('not-found', 'El usuario objetivo no existe.');
        }

        if (action === 'aprobar') {
            await targetUserRef.update({ rol: 'GESTOR' });
            return { success: true, message: 'Usuario aprobado exitosamente.' };
        } else if (action === 'rechazar') {
            // Opcional: Eliminar el documento o marcar como DENEGADO
            await targetUserRef.delete();
            return { success: true, message: 'Usuario rechazado y eliminado exitosamente.' };
        }
    } catch (error) {
        console.error("Error en gestionarAccesoUsuario:", error);
        throw new HttpsError('internal', 'Ocurrió un error al procesar la solicitud.');
    }
});
