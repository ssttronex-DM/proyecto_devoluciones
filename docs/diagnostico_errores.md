# Diagnóstico y Resolución de Errores

Hemos analizado minuciosamente los logs y la base de datos de tu proyecto de Firebase. Los resultados muestran que **todo tu código backend y frontend está operando correctamente**, pero hay tres configuraciones de infraestructura (Microsoft Azure, permisos de Cloud Run y extensiones de Firebase) que debemos ajustar para habilitar el flujo completo.

A continuación, te presentamos el diagnóstico detallado y la solución paso a paso para cada uno de los tres puntos.

---

## 1. Error de Microsoft SSO: `AADSTS50194`
> [!NOTE]
> **Causa**: Tu registro de aplicación en el portal de Microsoft Azure está configurado como **"Single Tenant"** (un solo inquilino/organización). Por defecto, Firebase intenta autenticar contra el endpoint `/common` (multi-tenant), lo cual Microsoft rechaza para aplicaciones de un solo inquilino.
>
> Nuestro código en `Login.jsx` ya está completamente preparado para soportar configuraciones de un solo inquilino, solo requiere que le indiques el ID del inquilino (Tenant ID) en las variables de entorno.

### Soluciones Disponibles:

#### Opción A (Recomendada - Cambio en Azure)
Si deseas que cualquier cuenta corporativa o externa autorizada pueda iniciar sesión, puedes cambiar el tipo de cuenta en Azure:
1. Ve al [Portal de Azure - Registro de aplicaciones](https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade).
2. Selecciona tu aplicación de **Gestión Devoluciones**.
3. Haz clic en **Authentication (Autenticación)** en el menú de la izquierda.
4. En **Supported account types (Tipos de cuenta compatibles)**, cámbialo a:
   * **"Accounts in any organizational directory (Any Microsoft Entra ID tenant - Multi-tenant)"** (Cuentas en cualquier directorio organizativo - Multi-inquilino).
5. Guarda los cambios. No requerirás cambiar código ni reiniciar el servidor.

#### Opción B (Configuración local en el cliente)
Si deseas mantener la aplicación estrictamente como Single-Tenant:
1. Ve al **Portal de Azure** y copia tu **Tenant ID (ID de inquilino)** (un identificador con formato UUID, ej. `12345678-abcd-1234-abcd-1234567890ab`).
2. Abre tu archivo local [`.env`](file:///c:/Dev/proyecto_devoluciones/web/cliente/.env) y añade la siguiente línea al final:
   ```env
   VITE_MICROSOFT_TENANT_ID=tu-tenant-id-de-azure
   ```
3. Guarda el archivo, cierra tu consola de desarrollo actual y vuelve a levantar el cliente con `npm run dev` para que Vite cargue la nueva variable.

---

## 2. Error en la Consulta de Devoluciones (CORS / IAM)
> [!IMPORTANT]
> **Causa**: Las funciones de Firebase v2 corren sobre la infraestructura de **Google Cloud Run**. Por defecto, por políticas de seguridad Zero-Trust de Google Cloud, las funciones no permiten invocaciones públicas sin autenticar. Cuando intentas llamarlas desde el portal del cliente, el navegador bloquea la consulta por seguridad CORS.
> 
> Para solucionar esto, debemos concederle permisos de "Invocador" al público general (`allUsers`) para la función `consultarDevolucionPublica`.

### Soluciones Disponibles:

#### Opción A (Desde tu terminal local)
Dado que tú tienes la sesión de Google Cloud autenticada en tu consola personal, ejecuta el siguiente comando en tu terminal para hacer pública la función (nota que el nombre del servicio en Cloud Run debe estar en minúsculas):
```powershell
gcloud run services add-iam-policy-binding consultardevolucionpublica --member="allUsers" --role="roles/run.invoker" --region="us-central1" --project="gestion-devoluciones-co"
```

#### Opción B (Desde la Consola de Google Cloud)
Si prefieres hacerlo de forma visual mediante el navegador:
1. Abre la consola de [Google Cloud Run - Permissions](https://console.cloud.google.com/run/detail/us-central1/consultardevolucionpublica/permissions?project=gestion-devoluciones-co).
2. Haz clic en **Agregar principal (Add Principal)**.
3. En el campo **Nuevos principales (New Principals)**, escribe exactamente `allUsers`.
4. En **Seleccionar un rol (Select a role)**, busca y selecciona:
   * **Cloud Run** -> **Invocador de Cloud Run (Cloud Run Invoker)**.
5. Haz clic en **Guardar (Save)** y confirma seleccionando **Hacer público (Allow Public Access)**.

---

## 3. No se envió el Correo con el Código de Seguimiento
> [!TIP]
> **Diagnóstico**: Hemos consultado directamente tu base de datos de Firestore en la nube mediante MCP y **confirmamos que la Cloud Function funcionó a la perfección**. 
> 
> Al registrar la devolución, se generó de manera exitosa el código único **`DEV-202606-8608`**, y la función inyectó correctamente un registro de correo electrónico premium con diseño HTML y tipografía Inter dentro de la colección `/mail` (Documento ID: `L3SckPm7UnNLiRkceEcG`).
>
> Para que este correo salga físicamente de la base de datos hacia la bandeja de entrada del usuario final, debes activar la extensión oficial **Trigger Email** de Firebase.

### Cómo habilitar el envío real de correos:
1. Abre tu consola de Firebase e ingresa a la sección de [Firebase Extensions](https://console.firebase.google.com/project/gestion-devoluciones-co/extensions).
2. Instala la extensión oficial **"Trigger Email from Firestore"** (`firestore-send-email`).
3. Durante el proceso de configuración de la extensión, introduce los siguientes datos:
   * **Collection path**: Escribe exactamente `mail`.
   * **SMTP connection URI**: Escribe la URL de conexión de tu servidor de correos (ej. `smtps://usuario:contraseña@smtp.gmail.com:465` o la correspondiente al SMTP de tu organización).
4. Haz clic en **Instalar extensión**. Una vez completada la instalación, la extensión escuchará automáticamente la colección `mail` y despachará todos los correos acumulados de manera inmediata.
