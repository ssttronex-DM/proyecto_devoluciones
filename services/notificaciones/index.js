const { onDocumentCreated, onDocumentUpdated } = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");

admin.initializeApp();
const db = admin.firestore();
const clientUrl = process.env.CLIENT_URL || "https://gestion-devoluciones-co.web.app";

/**
 * Trigger onUpdate: Escucha cambios en el documento y detecta transiciones de estado.
 * Crea un correo en la colección 'mail' con instrucciones y badges adaptadas al nuevo estado.
 */
exports.onUpdateDevolucionEmail = onDocumentUpdated("devoluciones/{devolucionId}", async (event) => {
    const change = event.data;
    if (!change) {
        console.log("No se recibieron datos en el trigger onUpdateDevolucionEmail");
        return;
    }
    const before = change.before.data();
    const after = change.after.data();

    // SPEC 08: Solo reaccionar ante cambios de estado_actual
    if (before.estado_actual === after.estado_actual) {
        return;
    }

    const nuevoEstado = after.estado_actual;
    const trackingCode = after.numero_seguimiento || "DEV-XXXXXXXX-XXXX";
    const correo = after.cabecera.correo;
    const responsable = after.cabecera.responsable;

    if (!correo) {
        console.log(`La devolución ${trackingCode} no tiene correo. No se enviará notificación.`);
        return;
    }

    console.log(`Cambio de estado detectado para la devolución ${trackingCode}: ${before.estado_actual} -> ${nuevoEstado}`);

    try {
        // Extraer último evento de historial para el comentario o diagnóstico
        const historial = after.historial || [];
        const ultimoEvento = historial[historial.length - 1] || {};
        const comentarioReciente = ultimoEvento.comentario_publico || ultimoEvento.comentario || "El estado de tu solicitud de devolución ha sido actualizado.";
        
        // Extracción de Diagnóstico (SPEC 08 modificado)
        const informeDiagnostico = after.informe_diagnostico || comentarioReciente;

        // Configuración de badges y textos de acuerdo al estado
        let badgeColor = "#F59E0B"; // Amarillo por defecto (PENDIENTE)
        let estadoLabel = nuevoEstado;
        let instruccionesEnvio = "";

        if (nuevoEstado === "EN_REVISION") {
            badgeColor = "#3B82F6"; // Azul
            estadoLabel = "EN REVISIÓN";
        } else if (nuevoEstado === "APROBADO" || nuevoEstado === "APROBADA") {
            badgeColor = "#10B981"; // Verde
            estadoLabel = "SOLICITUD APROBADA";
            instruccionesEnvio = `
              <div class="instructions-card" style="background-color: rgba(16, 185, 129, 0.1); border: 1px solid #10B981; border-radius: 8px; padding: 20px; margin-bottom: 30px;">
                <div style="font-weight: 700; color: #10B981; font-size: 16px; margin-bottom: 10px;">Instrucciones para Envío Físico:</div>
                <ol style="margin: 0; padding-left: 20px; color: #e5e5e5; font-size: 14px; line-height: 1.6;">
                  <li style="margin-bottom: 8px;">Por favor, empaca el producto o productos de forma segura (con su empaque original si es posible) para evitar daños en tránsito.</li>
                  <li style="margin-bottom: 8px;">Escribe el código único de seguimiento <strong style="color: #10B981;">${trackingCode}</strong> de manera clara y visible en el exterior del paquete.</li>
                  <li style="margin-bottom: 8px;">Envía el paquete físico al centro logístico de devoluciones:</li>
                </ol>
                <div style="background-color: #222222; border-radius: 6px; padding: 12px; margin-top: 10px; font-family: monospace; font-size: 14px; text-align: center; color: #ffffff; border: 1px solid #333333;">
                  Centro Logístico de Devoluciones<br>
                  Calle Principal #123-45, Bodega 4
                </div>
              </div>
            `;
        } else if (nuevoEstado === "RECHAZADO" || nuevoEstado === "RECHAZADA") {
            badgeColor = "#EF4444"; // Rojo
            estadoLabel = "SOLICITUD RECHAZADA";
            instruccionesEnvio = `
              <div class="instructions-card" style="background-color: rgba(239, 68, 68, 0.1); border: 1px solid #EF4444; border-radius: 8px; padding: 20px; margin-bottom: 30px;">
                <div style="font-weight: 700; color: #EF4444; font-size: 16px; margin-bottom: 10px;">Información Importante:</div>
                <p style="margin: 0; color: #e5e5e5; font-size: 14px; line-height: 1.6;">
                  Lamentamos informarte que tu solicitud no ha sido aprobada de acuerdo con el diagnóstico técnico realizado. Si tienes alguna duda o deseas apelar este resultado, ponte en contacto con nuestro equipo de atención al cliente utilizando tu número de seguimiento.
                </p>
              </div>
            `;
        } else if (nuevoEstado === "COMPLETADO" || nuevoEstado === "FINALIZADA") {
            badgeColor = "#10B981"; // Verde
            estadoLabel = nuevoEstado;
        }

        // Si es un estado final, adjuntar siempre el diagnóstico técnico
        if (['APROBADA', 'APROBADO', 'RECHAZADA', 'RECHAZADO', 'COMPLETADO', 'FINALIZADA'].includes(nuevoEstado)) {
            const diagColor = (nuevoEstado.includes("RECHAZ")) ? "#EF4444" : "#10B981";
            instruccionesEnvio += `
              <div class="instructions-card" style="background-color: ${diagColor === "#EF4444" ? "rgba(239, 68, 68, 0.1)" : "rgba(16, 185, 129, 0.1)"}; border: 1px solid ${diagColor}; border-radius: 8px; padding: 20px; margin-bottom: 30px;">
                <div style="font-weight: 700; color: ${diagColor}; font-size: 16px; margin-bottom: 10px;">Diagnóstico Técnico:</div>
                <p style="margin: 0; color: #e5e5e5; font-size: 14px; line-height: 1.6;">
                  ${informeDiagnostico}
                </p>
              </div>
            `;
        }

        const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background-color: #121212;
      color: #e5e5e5;
      margin: 0;
      padding: 0;
      -webkit-font-smoothing: antialiased;
    }
    .container {
      max-width: 600px;
      margin: 40px auto;
      background-color: #1a1a1a;
      border: 1px solid #2d2d2d;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
    }
    .header {
      background: linear-gradient(135deg, #1f1f1f 0%, #121212 100%);
      padding: 30px;
      text-align: center;
      border-bottom: 3px solid ${badgeColor};
    }
    .header h1 {
      margin: 0;
      color: #ffffff;
      font-size: 24px;
      font-weight: 700;
      letter-spacing: 0.5px;
    }
    .content {
      padding: 40px 30px;
    }
    .greeting {
      font-size: 18px;
      color: #ffffff;
      margin-bottom: 20px;
    }
    .lead-text {
      color: #a3a3a3;
      font-size: 16px;
      line-height: 1.6;
      margin-bottom: 30px;
    }
    .status-panel {
      background-color: #222;
      border: 1px solid #2d2d2d;
      padding: 24px;
      border-radius: 8px;
      margin-bottom: 30px;
    }
    .status-title {
      font-size: 12px;
      text-transform: uppercase;
      color: #a3a3a3;
      letter-spacing: 1px;
      margin-bottom: 10px;
    }
    .status-badge {
      display: inline-block;
      background-color: ${badgeColor};
      color: #ffffff;
      font-size: 14px;
      font-weight: 700;
      padding: 6px 16px;
      border-radius: 999px;
      margin-bottom: 15px;
      text-transform: uppercase;
    }
    .comment-title {
      font-size: 13px;
      font-weight: 600;
      color: #ffffff;
      margin-bottom: 6px;
    }
    .comment-text {
      font-size: 14px;
      color: #e5e5e5;
      line-height: 1.5;
      font-style: italic;
      background-color: #1a1a1a;
      padding: 12px;
      border-radius: 4px;
      border-left: 3px solid ${badgeColor};
    }
    .btn-container {
      text-align: center;
      margin: 40px 0 20px;
    }
    .btn {
      background-color: ${badgeColor};
      color: #ffffff !important;
      text-decoration: none;
      padding: 14px 32px;
      font-size: 16px;
      font-weight: 600;
      border-radius: 6px;
      display: inline-block;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.4);
      transition: background-color 0.2s;
    }
    .footer {
      background-color: #121212;
      padding: 20px;
      text-align: center;
      border-top: 1px solid #2d2d2d;
      font-size: 12px;
      color: #737373;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <img src="https://gestion-devoluciones-co.web.app/assets/logo-tronex-blanco.png" alt="Logo Tronex" width="150" style="display:block; border:0; margin: 0 auto 15px auto;" />
      <h1>ACTUALIZACIÓN DE ESTADO</h1>
    </div>
    <div class="content">
      <div class="greeting">Hola, ${responsable}</div>
      <div class="lead-text">
        Te informamos que tu solicitud de devolución con número de seguimiento <strong>${trackingCode}</strong> ha cambiado de estado.
      </div>
      
      <div class="status-panel">
        <div class="status-title">Nuevo Estado</div>
        <div class="status-badge">${estadoLabel}</div>
        
        <div class="comment-title">Comentario o Justificación del Gestor:</div>
        <div class="comment-text">"${comentarioReciente}"</div>
      </div>

      ${instruccionesEnvio}

      <div class="btn-container">
        <a href="${clientUrl}/estado?tracking=${trackingCode}" class="btn">Seguir mi Devolución</a>
      </div>
    </div>
    <div class="footer">
      Este es un correo automático. Por favor no respondas a este mensaje.<br>
      © ${new Date().getFullYear()} Gestión Devoluciones MVP. Todos los derechos reservados.
    </div>
  </div>
</body>
</html>
        `;

        await db.collection('mail').add({
            to: correo,
            from: "ssttronex@gsuite.tronex.com",
            message: {
                subject: `Actualización de tu Devolución - ${trackingCode}`,
                text: `Hola ${responsable}, el estado de tu devolución ${trackingCode} ha cambiado a ${estadoLabel}. Detalle: "${comentarioReciente}". Consúltala en ${clientUrl}/estado?tracking=${trackingCode}`,
                html: emailHtml
            }
        });

        console.log(`Documento de correo de actualización guardado en la colección 'mail' para ${correo}`);

    } catch (error) {
        console.error("Error en trigger onUpdateDevolucionEmail:", error);
    }
});

/**
 * Trigger onUpdate: Envía el correo de bienvenida/confirmación al cliente una vez se asigna el número de seguimiento.
 */
exports.onAsignacionSeguimientoEmail = onDocumentUpdated("devoluciones/{devolucionId}", async (event) => {
    const change = event.data;
    if (!change) {
        console.log("No se recibieron datos en el trigger onAsignacionSeguimientoEmail");
        return;
    }
    const before = change.before.data();
    const after = change.after.data();

    // Solo reaccionar cuando se asigne el numero_seguimiento por primera vez
    if (before.numero_seguimiento || !after.numero_seguimiento) {
        return;
    }

    const docData = after;
    const docId = change.after.id;
    const trackingCode = docData.numero_seguimiento;

    try {
        const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background-color: #121212;
      color: #e5e5e5;
      margin: 0;
      padding: 0;
      -webkit-font-smoothing: antialiased;
    }
    .container {
      max-width: 600px;
      margin: 40px auto;
      background-color: #1a1a1a;
      border: 1px solid #2d2d2d;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
    }
    .header {
      background: linear-gradient(135deg, #1f1f1f 0%, #121212 100%);
      padding: 30px;
      text-align: center;
      border-bottom: 3px solid #E50914;
    }
    .header h1 {
      margin: 0;
      color: #ffffff;
      font-size: 24px;
      font-weight: 700;
      letter-spacing: 0.5px;
    }
    .content {
      padding: 40px 30px;
    }
    .greeting {
      font-size: 18px;
      color: #ffffff;
      margin-bottom: 20px;
    }
    .lead-text {
      color: #a3a3a3;
      font-size: 16px;
      line-height: 1.6;
      margin-bottom: 30px;
    }
    .badge-container {
      background-color: #222;
      border: 1px dashed #E50914;
      padding: 20px;
      border-radius: 8px;
      text-align: center;
      margin-bottom: 30px;
    }
    .badge-title {
      font-size: 12px;
      text-transform: uppercase;
      color: #a3a3a3;
      letter-spacing: 1px;
      margin-bottom: 5px;
    }
    .tracking-code {
      font-size: 28px;
      font-weight: 800;
      color: #E50914;
      letter-spacing: 1px;
    }
    .products-card {
      background-color: #222222;
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 30px;
    }
    .products-title {
      color: #ffffff;
      font-size: 16px;
      font-weight: 600;
      margin-top: 0;
      margin-bottom: 15px;
      border-bottom: 1px solid #333333;
      padding-bottom: 8px;
    }
    .product-item {
      padding: 10px 0;
      border-bottom: 1px solid #2d2d2d;
    }
    .product-item:last-child {
      border-bottom: none;
    }
    .product-name {
      color: #ffffff;
      font-weight: 600;
      font-size: 14px;
    }
    .product-details {
      font-size: 12px;
      color: #a3a3a3;
      margin-top: 4px;
    }
    .btn-container {
      text-align: center;
      margin: 40px 0 20px;
    }
    .btn {
      background-color: #E50914;
      color: #ffffff !important;
      text-decoration: none;
      padding: 14px 32px;
      font-size: 16px;
      font-weight: 600;
      border-radius: 6px;
      display: inline-block;
      box-shadow: 0 4px 15px rgba(229, 9, 20, 0.4);
      transition: background-color 0.2s;
    }
    .footer {
      background-color: #121212;
      padding: 20px;
      text-align: center;
      border-top: 1px solid #2d2d2d;
      font-size: 12px;
      color: #737373;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <img src="https://gestion-devoluciones-co.web.app/assets/logo-tronex-blanco.png" alt="Logo Tronex" width="150" style="display:block; border:0; margin: 0 auto 15px auto;" />
      <h1>GESTIÓN DE DEVOLUCIONES</h1>
    </div>
    <div class="content">
      <div class="greeting">Hola, ${docData.cabecera.responsable}</div>
      <div class="lead-text">
        Hemos recibido exitosamente tu solicitud de devolución para la empresa <strong>${docData.cabecera.razonSocial}</strong> (NIT: ${docData.cabecera.nit}). Tu solicitud ha sido registrada bajo el estado inicial de <strong>PENDIENTE</strong>.
      </div>
      
      <div class="badge-container">
        <div class="badge-title">Tu Número de Seguimiento Único</div>
        <div class="tracking-code">${trackingCode}</div>
      </div>
 
      <div class="products-card">
        <div class="products-title">Resumen de Productos Declarados</div>
        ${docData.productos.map(p => `
          <div class="product-item">
            <div class="product-name">Código: ${p.codigo} - Serial del Equipo / Lote: ${p.serial_of_the_item_lot}</div>
            <div class="product-details">Causa: ${p.causa}</div>
            <div class="product-details" style="font-style: italic;">"${p.descripcion}"</div>
          </div>
        `).join('')}
      </div>

      <div class="btn-container">
        <a href="${clientUrl}/estado?tracking=${trackingCode}" class="btn">Consultar Estado de Devolución</a>
      </div>
    </div>
    <div class="footer">
      Este es un correo automático. Por favor no respondas a este mensaje.<br>
      © ${new Date().getFullYear()} Gestión Devoluciones MVP. Todos los derechos reservados.
    </div>
  </div>
</body>
</html>
        `;

        await db.collection('mail').add({
            to: docData.cabecera.correo,
            from: "ssttronex@gsuite.tronex.com",
            message: {
                subject: `Confirmación de Solicitud de Devolución - ${trackingCode}`,
                text: `Hola ${docData.cabecera.responsable}, hemos recibido tu solicitud de devolución con código de seguimiento ${trackingCode}.`,
                html: emailHtml
            }
        });

        console.log(`Documento de correo de bienvenida guardado en colección 'mail' para ${docData.cabecera.correo}`);

    } catch (error) {
        console.error("Error en trigger onCreateDevolucionEmail:", error);
    }
});
