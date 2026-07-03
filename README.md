# Sistema de Gestión de Devoluciones - Monorepositorio

¡Bienvenido al monorepositorio del **Sistema de Gestión de Devoluciones**! Este proyecto ha sido reestructurado bajo una arquitectura moderna de **Slices Verticales** y **Raíz Plana (Flat-Root)**, utilizando **NPM Workspaces** para ofrecer un desarrollo modular, escalable y optimizado para la programación asistida por Inteligencia Artificial (Antigravity).

---

## 🛠️ Arquitectura

Para garantizar un aislamiento estricto de contextos y un alto rendimiento durante el ciclo de vida del software, el sistema divide su lógica y presentación en módulos independientes:

1. **Slices Verticales & Flat-Root:** La raíz del proyecto prescinde de una carpeta `src/` global. En su lugar, cada portal frontend y servicio de backend (Cloud Functions) vive como un paquete autónomo en el primer nivel del proyecto. Esto reduce drásticamente el ruido en el contexto de la IA y minimiza las regresiones colaterales.
2. **Aislamiento Multidominio:** El portal orientado al cliente final (`web/cliente`) y la consola de administración (`web/gestor`) son aplicaciones Vite/React independientes y herméticas. Sus compilados, configuraciones y dependencias no se interfieren mutuamente.
3. **Módulo Compartido (`@devoluciones/compartido`):** Para evitar la duplicación de código sin comprometer la independencia de los portales, la lógica común (servicios de base de datos Firebase, componentes de diseño atómicos y variables CSS) se centraliza en `web/compartido/`. Este paquete se distribuye internamente a través de NPM Workspaces.

---

## 📂 Estructura de Directorios

A continuación se detalla la estructura simplificada del monorepositorio:

```text
/ (Raíz)
├── docs/                       # Documentación y especificaciones técnicas (Specs)
│   └── SPECS/                  # Especificaciones de negocio y criterios de aceptación
├── firebase/                   # Configuración de base de datos e infraestructura
│   ├── firestore.rules         # Reglas de seguridad para Firestore (Zero-Trust)
│   └── firestore.indexes.json  # Índices compuestos requeridos
├── services/                   # Backend y servicios autónomos (Cloud Functions)
│   └── devoluciones/           # Servicio de Devoluciones (Contiene package.json propio)
├── web/                        # Aplicaciones y librerías del Frontend
│   ├── cliente/                # Portal público para clientes (Vite + React)
│   ├── gestor/                 # Consola de administración para gestores (Vite + React)
│   └── compartido/             # Módulo npm común (@devoluciones/compartido)
├── firebase.json               # Configuración central del despliegue de Firebase
├── .firebaserc                 # Asociación de alias y targets de alojamiento
└── package.json                # Configuración de NPM Workspaces raíz
```

---

## 🚀 Guía de Inicio Rápido

### Requisitos Previos

Asegúrate de tener instaladas las siguientes herramientas en tu máquina de desarrollo:

- **Node.js** (v18.0.0 o superior; recomendado v20.x)
- **NPM** (v9.0.0 o superior)
- **Firebase CLI** (`npm install -g firebase-tools`)

### Instalación de Dependencias

Ejecuta el siguiente comando en la raíz del proyecto. NPM detectará los workspaces de forma automática e instalará y enlazará todas las dependencias cruzadas (incluyendo `@devoluciones/compartido`):

```bash
npm install
```

### Comandos de Desarrollo

Gracias a NPM Workspaces, puedes ejecutar comandos y levantar los servidores de desarrollo de los portales directamente desde la raíz usando el flag `-w` (workspace):

*   **Levantar Portal de Clientes:**
    ```bash
    npm run dev -w web/cliente
    ```
*   **Levantar Consola del Gestor:**
    ```bash
    npm run dev -w web/gestor
    ```
*   **Ejecutar Emuladores de Firebase:**
    Para probar las funciones y las reglas de seguridad de Firestore localmente:
    ```bash
    firebase emulators:start
    ```

---

## 📦 Comandos de Despliegue (Firebase Multi-Hosting)

El despliegue de los portales se gestiona utilizando **Firebase Multi-site Hosting**, lo que nos permite servir el portal de clientes y el portal administrativo en dominios/sitios web completamente diferentes dentro del mismo proyecto Firebase.

### 1. Configuración Única de Targets (Asociación de Sitios)

Antes del primer despliegue en un entorno nuevo, se deben registrar los targets de hosting localmente. Ejecuta estos comandos en la raíz (reemplazando los nombres de sitio si trabajas en producción o staging):

```bash
# Asociar portal público de clientes
firebase target:apply hosting devoluciones-publico cliente-site

# Asociar consola administrativa de gestores
firebase target:apply hosting devoluciones-admin gestor-site
```

### 2. Compilación (Build)

Compila los portales correspondientes desde la raíz antes de desplegar:

```bash
# Compilar portal de clientes
npm run build -w web/cliente

# Compilar portal del gestor
npm run build -w web/gestor
```

### 3. Despliegue en Firebase

*   **Desplegar Todo** (Hosting, Firestore Rules, Cloud Functions):
    ```bash
    firebase deploy
    ```
*   **Desplegar Solo Hosting** (Portales Frontend):
    ```bash
    firebase deploy --only hosting
    ```
*   **Desplegar un Portal Específico**:
    ```bash
    firebase deploy --only hosting:devoluciones-publico
    # o bien:
    firebase deploy --only hosting:devoluciones-admin
    ```
*   **Desplegar Cloud Functions**:
    ```bash
    firebase deploy --only functions
    ```

---

## 📝 Especificaciones de Contratos (Specs)

Toda la lógica de negocio, arquitectura y especificaciones del MVP están documentadas de forma modular en formato markdown. Puedes acceder a las guías detalladas en la siguiente ruta:

👉 **[Directorio de Specs del Proyecto](file:///c:/Dev/proyecto_devoluciones/docs/SPECS/README.md)**

Allí encontrarás especificaciones individuales para cada funcionalidad:
*   [SPEC 00: Arquitectura de Proyecto y Workspaces](file:///c:/Dev/proyecto_devoluciones/docs/SPECS/00-arquitectura-y-workspace.md)
*   [SPEC 01: Registro de Devolución (Público)](file:///c:/Dev/proyecto_devoluciones/docs/SPECS/01-registro-web-publico.md)
*   [SPEC 05: Servicios Backend y Notificaciones](file:///c:/Dev/proyecto_devoluciones/docs/SPECS/05-servicios-backend-y-notificaciones.md)
*   [SPEC 07: Despliegue y Multi-Hosting](file:///c:/Dev/proyecto_devoluciones/docs/SPECS/07-despliegue-multi-hosting.md)

---

## 🤝 Reglas de Contribución y Desarrollo

Para mantener la salud de la base de código y facilitar la interacción con agentes de Inteligencia Artificial:

*   **Aislamiento de Slices:** Nunca importes código directamente de un portal a otro (por ejemplo, importar algo de `web/cliente/` dentro de `web/gestor/`). El acoplamiento estrecho provoca regresiones colaterales difíciles de depurar.
*   **Promoción al Módulo Compartido:** Si una función, tipo, estilo o componente visual es requerido por más de un portal frontend, debe ser trasladado a `@devoluciones/compartido` y exportado de forma explícita.
*   **Arquitectura Sin Estado Cruzado:** Asegúrate de que las llamadas del frontend utilicen los contratos de Cloud Functions definidos en los Specs de API para evitar acoplamientos innecesarios.
*   **Estilo de Código e Integridad de Comentarios:** Mantén todos los comentarios de código y JSDocs existentes. Utiliza `oxlint` para revisiones rápidas antes de subir tus commits (`npm run lint -w web/cliente`).
