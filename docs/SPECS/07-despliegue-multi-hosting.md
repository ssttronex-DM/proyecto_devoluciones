# SPEC 07: Despliegue y Multi-Hosting

## 1. Contexto y Objetivos
El proyecto requiere dos puntos de entrada independientes: uno para el cliente final y otro para la gestión administrativa. Para lograr esto sin mezclar el código ni los dominios, se implementa **Firebase Multi-site Hosting**.

## 2. Configuración de Hosting
El archivo `firebase.json` define dos objetivos de hosting independientes:

```json
"hosting": [
  {
    "target": "cliente",
    "public": "web/cliente/dist",
    "rewrites": [{ "source": "**", "destination": "/index.html" }]
  },
  {
    "target": "gestor",
    "public": "web/gestor/dist",
    "rewrites": [{ "source": "**", "destination": "/index.html" }]
  }
]
```

## 3. Targets de Firebase
Para que el CLI de Firebase sepa qué código subir a qué sitio, se utilizan `targets`. Estos se configuran una sola vez por entorno:

- **Portal Público:**
  `firebase target:apply hosting devoluciones-publico cliente-site`
- **Portal Administrativo:**
  `firebase target:apply hosting devoluciones-admin gestor-site`

## 4. Flujo de Despliegue
Cada portal debe compilarse de forma independiente antes de ser desplegado. Gracias a NPM Workspaces, esto se puede orquestar desde la raíz:

1. **Compilar:** `npm run build -w web/cliente` (o `gestor`).
2. **Desplegar todo:** `firebase deploy`.
3. **Desplegar solo hosting:** `firebase deploy --only hosting`.

## 5. Criterios de Aceptación (Despliegue)
- [ ] El archivo `.firebaserc` contiene los targets `devoluciones-publico` y `devoluciones-admin`.
- [ ] El despliegue de un portal no sobreescribe ni afecta la disponibilidad del otro.
- [ ] Cada sitio tiene su propia URL de Firebase Hosting (ej: `app.web.app` y `admin.web.app`).
