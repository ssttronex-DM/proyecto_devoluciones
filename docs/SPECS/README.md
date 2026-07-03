# SPECS del Proyecto de Devoluciones

Esta carpeta contiene las especificaciones funcionales y técnicas del MVP para que el equipo pueda revisar, desarrollar y hacer code review por entregables pequeños y modulares.

## Tablero de Control de Desarrollo

| # | Especificación | Estado Spec | Estado Desarrollo | Responsable | Siguiente Acción / Notas |
|---|---|---|---|---|---|
| 00 | [Arquitectura y Workspace](00-arquitectura-y-workspace.md) | 🟢 Aprobado | 🟢 Completado | - | Estructura Flat-Root y NPM Workspaces implementada para aislamiento de contexto. |
| 01 | [Registro de Devolución](01-registro-web-publico.md) | 🟢 Aprobado | 🟢 Completado | - | Frontend público implementado con Vite/React. |
| 02 | [Consulta de Estado Pública](02-consulta-estado-publica.md) | 🟢 Aprobado | 🟢 Completado | - | Callable Cloud Function y Frontend de consulta pública integrados de forma segura. |
| 03 | [Bandeja del Gestor](03-bandeja-gestor.md) | 🟢 Aprobado | 🟢 Completado | - | Dashboard operativo, métricas y filtros reactivos integrados con Firestore onSnapshot. |
| 04 | [Detalle y Gestión](04-detalle-gestion.md) | 🟢 Aprobado | 🟢 Completado | - | Pantalla a doble columna, lightbox (CA1), transiciones validadas (CA2) y notas privadas (CA3). |
| 05 | [Servicios Backend y Notificaciones](05-servicios-backend-y-notificaciones.md) | 🟢 Aprobado | 🟢 Completado | - | Extensión Trigger Email configurada con Brevo (SMTP Relay) para mayor fluidez. |
| 06 | [Seguridad y Datos](06-seguridad-y-datos.md) | 🟢 Aprobado | 🟢 Completado | - | Reglas de Firestore desplegadas y Microsoft SSO operativo. |
| 07 | [Despliegue y Multi-Hosting](07-despliegue-multi-hosting.md) | 🟢 Aprobado | 🟢 Completado | - | Configuración de targets de Firebase para portales independientes. |
| 08 | [Automatización Notificaciones Email](08-automatizacion-notificaciones-email.md) | 🟡 En revisión | 🔴 No Iniciado | - | Trigger para envío de correos por cambio de estado en devoluciones. |

*Leyendas de Estado:*
- **Estado Spec:** 🔴 En borrador | 🟡 En revisión | 🟢 Aprobado
- **Estado Desarrollo:** 🔴 No Iniciado | 🟡 En Progreso | 🔵 En Code Review | 🟢 Completado

---

## Bitácora de Logros y Configuración (Junio 2026)

### 🔐 Seguridad y Autenticación
- **Microsoft SSO (Azure AD):** Se resolvió el error `AADSTS7000215` configurando correctamente el **Client Secret Value** (en lugar del ID) en Firebase Auth. El login corporativo está 100% operativo.
- **Reglas de Firestore:** Se implementaron y desplegaron reglas de seguridad que validan el rol del usuario mediante la función `esGestorOAdmin()`. Solo usuarios con `rol: "GESTOR"` o `"ADMIN"` en la colección `usuarios` pueden acceder al dashboard.
- **Aprovisionamiento:** Se estableció el flujo de creación manual de gestores en Firestore para garantizar el acceso controlado (Zero-Trust).

### 📧 Notificaciones y Backend
- **Firebase Trigger Email Extension (Brevo):** Se migró la configuración de Microsoft 365 a **Brevo (SMTP Relay)** para evitar bloqueos de seguridad corporativos. Se configuró la autenticación mediante URI (`smtp://user:pass@host:587`) y se validó el remitente **ssttronex@gsuite.tronex.com**. El flujo ahora es más fluido y robusto para el MVP.
- **Cloud Functions:** Se identificó y documentó que el servicio en Cloud Run debe llamarse en minúsculas (`consultardevolucionpublica`) para evitar errores de recurso no encontrado durante despliegues de IAM.

### 💻 Frontend y UX
- **Dashboard en Tiempo Real:** Las listas y contadores del dashboard ahora son reactivos gracias a la integración correcta de los permisos de Firestore.
- **Corrección de Errores:** Se solucionó un crash en la pantalla de detalles (`DetalleGestion.jsx`) relacionado con la importación de iconos de `lucide-react`.

---

## Estructura de Trabajo
1. **Desarrollo Iterativo:** Se recomienda implementar el proyecto spec por spec en el orden sugerido (01 al 06).
2. **Criterios de Aceptación:** Antes de pasar un spec a "Completado", se deben verificar todos los Criterios de Aceptación (CA) detallados en su respectivo archivo.
3. **Código Limpio y Pruebas:** Cada spec desarrollado debe pasar por revisión de código (Pull Request) y pruebas unitarias/operativas.

## Reglas de Escritura de Specs
- Enfocarse en el comportamiento observable del sistema.
- Definir criterios de aceptación claros y medibles.
- Evitar detalles excesivos de implementación ajenos al MVP.
- Si un tema técnico crece demasiado, dividirlo en una sub-especificación.

