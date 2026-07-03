# Product Requirements Document (PRD): Sistema de Gestión de Devoluciones (Core Foundation)

## Versión
* Fecha: 2026-06-25
* Autor: Equipo de Producto
* Alcance: MVP de gestión de devoluciones centrado en registro público, seguimiento sin login y panel privado para gestores.

## 1. PROPÓSITO Y ALCANCE

### 1.1. Propósito
Crear una plataforma digital para gestionar devoluciones de producto que reduzca fricción para el cliente, facilite el seguimiento transparente y ofrezca al equipo gestor un control operativo seguro y en tiempo real.

### 1.2. Problema que resuelve
Actualmente la devolución se maneja con procesos manuales y canales dispersos, lo que provoca demoras, errores en la información y falta de visibilidad para clientes y gestores.

### 1.3. Alcance de la primera fase
* Registro público de devoluciones sin necesidad de autenticación.
* Consulta de estado segura mediante número de seguimiento o NIT/Cédula (con validador adicional).
* Panel privado para gestores con búsqueda, filtros, actualización de estados y notas internas.
* Integración de almacenamiento de adjuntos en Cloud Storage y notificaciones por correo.
* Devoluciones multi-producto: Permite que el cliente registre múltiples productos (de 1 a N) asociados a una única factura en una misma solicitud de devolución.

### 1.4. Fuera de alcance en fase 1
* Inteligencia artificial aplicada a diagnósticos o clasificación automática.
* Integración con ERP o sistemas externos de inventario.
* Gestión de usuarios finales con roles complejos fuera de gestor/administrador.

## 2. OBJETIVOS Y METAS

### 2.1. Objetivos
* Digitalizar el proceso de devolución.
* Mejorar la trazabilidad de cada caso.
* Fortalecer el control interno del área de gestión.

### 2.2. Métricas clave
* T1: Porcentaje de registros exitosos en formulario de devolución.
* T2: Tiempo medio de respuesta desde creación hasta primera acción del gestor.
* T3: Porcentaje de consultas de estado exitosas.
* T4: Número de accesos no autorizados bloqueados por reglas de seguridad.

## 3. USUARIOS Y ROLES

### 3.1. Cliente
* Acceso público sin login.
* Registra devolución con datos básicos y adjuntos.
* Consulta estado por número de seguimiento o NIT/Cédula.

### 3.2. Gestor
* Acceso privado con Firebase Authentication.
* Visualiza solicitudes en tiempo real.
* Filtra, busca, actualiza estado y añade comentarios internos.
* Genera diagnóstico técnico.

## 4. REQUERIMIENTOS FUNCIONALES

### 4.1. Portal Cliente

#### 4.1.1. Pantalla principal
* Opción clara para registrar nueva devolución.
* Opción clara para consultar estado.

#### 4.1.2. Formulario de registro
Campos obligatorios:
1. NIT o Cédula
2. Razón Social
3. Responsable
4. Número de contacto
5. Correo electrónico
6. Adjuntar factura (`.pdf`, `.jpg`, `.png`) - Archivo único para toda la solicitud.
7. Listado de productos a devolver (sección dinámica para agregar de 1 a N ítems). Por cada producto se requiere:
   - Código de producto
   - Serial de producto (u opcional según categoría)
   - Causa de devolución (selección única)
   - Descripción de la novedad
   - Evidencias fotográficas (específicas por producto)

#### 4.1.3. Validaciones y usabilidad
* Validación de correo y formatos.
* Interfaz dinámica para agregar, editar y eliminar productos de la lista antes del envío.
* Tooltips para `Código de producto` y `Serial de producto`.
* Recomendaciones claras para fotos de soporte por producto.
* Previsualización y tamaño máximo de archivos (factura y fotos de productos).

#### 4.1.4. Confirmación y seguimiento
* Generación de código de seguimiento único.
* Visualización inmediata del código en pantalla.
* Envío automático de correo con número de seguimiento.

#### 4.1.5. Consulta de estado
* Búsqueda pública por número de seguimiento. Para búsquedas basadas únicamente en NIT/Cédula, se solicitará obligatoriamente el correo electrónico del responsable como verificación adicional de seguridad.
* Visualización del estado actual e historial público de cambios del caso (se ocultan campos sensibles como la factura, evidencias fotográficas completas y notas del gestor).

### 4.2. Portal Gestor

#### 4.2.1. Autenticación
* Login mediante email y contraseña con Firebase Auth.

#### 4.2.2. Dashboard
* Contadores de estados (`Pendiente`, `En revisión`, y `Resueltas` - que agrupa la métrica sumada de solicitudes con estado `APROBADA`, `RECHAZADA` y `FINALIZADA`).
* Tabla cronológica de solicitudes.
* Búsqueda por NIT o número de seguimiento.
* Filtros por estado, fecha y causa.

#### 4.2.3. Detalle de solicitud
* Datos completos del cliente y listado detallado de todos los productos incluidos en la solicitud.
* Visor de factura y galería organizada de evidencias fotográficas por cada producto devuelto.
* Selector de estado global para la devolución.
* Campo de comentarios internos del caso.
* Editor de informe de diagnóstico técnico (individualizado por producto o consolidado por caso).

## 5. ARQUITECTURA DE DATOS Y FLUJO

La solución se apoya en Firebase para reducir la complejidad operativa y sostener un MVP escalable.

```mermaid
graph TD
    subgraph Cliente
        A[Frontend Público]
        User[Usuario Final]
    end
    subgraph Gestor
        B[Frontend Privado]
        Staff[Usuario Gestor]
    end
    subgraph Firebase
        C[Firestore]
        D[Cloud Storage]
        E[Auth]
        F[Cloud Functions]
    end
    subgraph Externo
        G[Email Service]
    end

    %% Flujos Cliente
    A -->|1. Sube archivos| D
    A -->|2. Guarda datos| C
    C -->|3. Trigger| F
    F -->|4. Envía email| G
    G -->|Notificación| User
    User -->|Consulta estado| A

    %% Flujos Gestor
    Staff -->|Autenticación| B
    B -->|Usa Firebase Auth| E
    B -->|Consulta/Actualiza| C
    B -->|Ver adjuntos| D
```

### 5.1. Flujo transaccional
1. Cliente sube adjuntos a Cloud Storage.
2. Cliente crea registro en `devoluciones` con referencias a los adjuntos y estado `PENDIENTE`.
3. Cloud Function genera `numero_seguimiento`, registra la entrada inicial en el historial, y envía correo de confirmación al cliente.
4. Gestor consume la lista en tiempo real y actualiza estado, comentarios internos o diagnóstico técnico.
5. Al actualizarse el estado (p. ej., a `APROBADA` o `RECHAZADA`), una Cloud Function registra el evento en el historial y envía una notificación por correo electrónico con los detalles del cambio al cliente.

## 6. MODELO DE DATOS

### 6.1. Colección `devoluciones`

Campos principales:
* `id`
* `numero_seguimiento`
* `nit_cedula`
* `razon_social`
* `responsable`
* `numero_contacto`
* `correo_responsable`
* `factura_url` (URL del archivo PDF/imagen de la factura en Cloud Storage)
* `productos` (Array de productos devueltos en la solicitud: `[{ codigo_producto, serial_producto, causa_devolucion, descripcion_novedad, fotos }]`)
  - `codigo_producto` (Código único del producto)
  - `serial_producto` (Serial de identificación del producto)
  - `causa_devolucion` (Enum de la causa)
  - `descripcion_novedad` (Comentarios del cliente sobre la falla)
  - `fotos` (Array de URLs de evidencias fotográficas para este producto)
* `estado`
* `historial` (Array de cambios de estado para trazabilidad: `[{ estado, fecha, comentario, actualizado_por }]`)
* `comentarios_gestor` (Notas internas no visibles al público)
* `informe_diagnostico` (Resultado técnico de la revisión técnica, puede estructurarse por producto)
* `metadata`

### 6.2. Valor de enums
* `causa_devolucion`: `PEDIDO_INCOMPLETO`, `DAÑO_APARENTE`, `EMPAQUE_DAÑADO`, `PRODUCTO_DIFERENTE`, `DESISTIMIENTO`, `ASESORIA_INADECUADA`
* `estado`: `PENDIENTE`, `EN_REVISION`, `APROBADA`, `RECHAZADA`, `FINALIZADA`

### 6.3. Ejemplo de documento

```json
{
  "id": "auto_id",
  "numero_seguimiento": "DEV-202606-4839",
  "nit_cedula": "900123456-1",
  "razon_social": "Distribuciones Industriales SAS",
  "responsable": "Carlos Mario Restrepo",
  "numero_contacto": "+573005551234",
  "correo_responsable": "carlos.restrepo@distri-industriales.com",
  "factura_url": "https://storage.googleapis.com/bucket/factura.pdf",
  "productos": [
    {
      "codigo_producto": "PROD-9982",
      "serial_producto": "SN-XYZ-778129-B",
      "causa_devolucion": "DAÑO_APARENTE",
      "descripcion_novedad": "El equipo llegó con un golpe en el chasis lateral izquierdo, no enciende el display principal al conectarlo a la corriente.",
      "fotos": [
        "https://storage.googleapis.com/bucket/foto_1.jpg",
        "https://storage.googleapis.com/bucket/foto_2.jpg"
      ]
    },
    {
      "codigo_producto": "PROD-1024",
      "serial_producto": "SN-XYZ-992811-A",
      "causa_devolucion": "PRODUCTO_DIFERENTE",
      "descripcion_novedad": "Se solicitó la versión en color azul y se recibió la versión en color gris.",
      "fotos": [
        "https://storage.googleapis.com/bucket/foto_3.jpg"
      ]
    }
  ],
  "estado": "PENDIENTE",
  "historial": [
    {
      "estado": "PENDIENTE",
      "fecha": "2026-06-25T16:00:00Z",
      "comentario": "Solicitud creada por el cliente.",
      "actualizado_por": "cliente"
    }
  ],
  "comentarios_gestor": "",
  "informe_diagnostico": "",
  "metadata": {
    "created_at": "2026-06-25T16:00:00Z",
    "updated_at": "2026-06-25T16:00:00Z",
    "actualizado_por": "sistema-trigger"
  }
}
```

### 6.4. Colección `usuarios`

Campos:
* `uid`
* `email`
* `nombre`
* `rol` (`GESTOR`, `ADMINISTRADOR`)
* `activo`
* `metadata`

## 7. SEGURIDAD

* Permitir escritura de `devoluciones` sin autenticación.
* Restringir lectura de `devoluciones` a consultas específicas (ocultando adjuntos y comentarios internos en las respuestas a consultas públicas).
* Requerir validación de correo del responsable para consultas basadas exclusivamente en NIT/Cédula, previniendo la exposición pública de devoluciones a terceros.
* Prohibir lectura masiva de la colección por usuarios anónimos.
* Requerir autenticación para cambios en estados y datos internos.
* Validar formatos de correo, documentos y enums.

## 8. EXPERIENCIA DE USUARIO

### 8.1. Cliente
* Inicio simple con dos caminos.
* Formulario responsive y validado.
* Confirmación con número de seguimiento visible.
* Consulta de estado sin login.

### 8.2. Gestor
* Login seguro.
* Dashboard con métricas y lista.
* Detalle de caso con control de estado y evidencia.

## 9. ESTRUCTURA DE PROYECTO

Para maximizar el rendimiento de la codificación asistida por la IA en el entorno de desarrollo Antigravity, el proyecto se estructurará siguiendo un enfoque de **Slices Verticales**. El aislamiento estricto de contexto asegura que cambios en la lógica de las devoluciones no afecten el módulo de notificaciones o la interfaz del cliente/gestor.

```
/
├── src/
│   ├── modules/
│   │   ├── returns/                # Slice: Lógica de Negocio de Devoluciones (Core)
│   │   │   ├── domain/             # Modelos, Tipos y Validaciones
│   │   │   ├── api/                # Servicios y llamadas a Firebase
│   │   │   └── tests/              # Pruebas unitarias del dominio
│   │   ├── notifications/          # Slice: Motor de Notificaciones
│   │   │   ├── triggers/           # Lógica de disparo de alertas
│   │   │   └── templates/          # Diseños de correos electrónicos
│   │   └── auth/                   # Slice: Gestión de Acceso (RBAC)
│   ├── web/
│   │   ├── customer-portal/        # UI: Experiencia del Cliente (Public)
│   │   │   ├── registration/       # Formulario dinámico de devoluciones
│   │   │   └── tracking/           # Consulta de estado segura
│   │   ├── manager-portal/         # UI: Panel de Operaciones (Private)
│   │   │   ├── dashboard/          # Métricas y lista de casos
│   │   │   └── case-detail/        # Revisión, diagnóstico y estados
│   │   └── shared-ui/              # Design System (Componentes Atómicos)
│   └── functions/                  # Backend: Firebase Cloud Functions
│       ├── returns-functions/      # Lógica serveless de devoluciones
│       └── notification-functions/ # Lógica serveless de notificaciones
├── firebase/                       # Configuración e Infraestructura
│   ├── firestore.rules             # Reglas de seguridad
│   ├── firestore.indexes.json      # Índices de consulta
│   └── storage.rules               # Reglas de almacenamiento
├── README.md
└── firebase.json
```

## 10. PLAN DE IMPLEMENTACIÓN

### 10.1. Fase 1: Backend
* Modelar Firestore y reglas.
* Implementar Cloud Functions de seguimiento y notificaciones.
* Configurar Cloud Storage.

### 10.2. Fase 2: Cliente
* Desarrollar formulario y carga de archivos.
* Implementar consulta de estado.
* Añadir validaciones y confirmaciones.

### 10.3. Fase 3: Gestor
* Implementar autenticación.
* Construir dashboard y filtros.
* Desarrollar detalle de solicitud.

## 11. CRITERIOS DE ÉXITO

* 100% de devoluciones registradas con número de seguimiento.
* Consulta de estado funcionando con datos correctos.
* Acceso seguro y controlado para gestores.
* Registros públicos no accesibles de forma masiva.

## 12. RIESGOS

* Lectura pública indebida: reglas de Firestore.
* Archivos pesados: compresión en cliente.
* Escrituras concurrentes: diseño de documento y uso de índices.
* Calidad de datos: validaciones de frontend y backend.

## 13. NOTAS FINALES

La primera versión se orienta a un MVP funcional con una base escalable que permita agregar IA y analítica en una segunda fase.
