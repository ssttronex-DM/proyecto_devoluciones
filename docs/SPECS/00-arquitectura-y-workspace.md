# SPEC 00: Arquitectura de Proyecto y Workspaces

## 1. Contexto y Objetivos
Para maximizar el rendimiento del desarrollo asistido por IA (Antigravity) y asegurar la escalabilidad del sistema, el proyecto se ha estructurado siguiendo un enfoque de **Slices Verticales** y **Raíz Plana (Flat-Root)**.

El objetivo es minimizar el "ruido" de contexto para la IA, asegurando que cada módulo sea independiente y autosuficiente.

## 2. Estructura de Directorios (Flat-Root)
La raíz del proyecto no contiene una carpeta `src/` global. En su lugar, cada servicio y portal reside en el primer nivel:

```text
/
├── firebase/               # Configuraciones de infraestructura (Rules, Indexes)
├── services/
│   └── devoluciones/       # Backend (Cloud Functions) con su propio package.json
├── web/
│   ├── cliente/            # Portal público (Vite/React)
│   ├── gestor/             # Portal administrativo (Vite/React)
│   └── compartido/         # Módulo NPM local para código común
└── package.json            # Configuración de NPM Workspaces
```

## 3. NPM Workspaces
Se utiliza **NPM Workspaces** para gestionar el proyecto como un monorepositorio. Esto permite:
- Compartir lógica de negocio y estilos sin duplicar archivos.
- Resolver dependencias de forma centralizada en la raíz.
- Usar nombres de paquetes semánticos para importaciones internas.

### Paquete Compartido (`@devoluciones/compartido`)
Ubicado en `web/compartido/`, este paquete expone:
- `nucleo/`: Configuración de Firebase y servicios compartidos.
- `estilos/`: CSS global y tokens de diseño.
- `componentes/`: Componentes de UI atómicos reutilizables.

**Ejemplo de uso:**
```javascript
import { db } from '@devoluciones/compartido/nucleo/firebase';
import '@devoluciones/compartido/estilos/global.css';
```

## 4. Aislamiento de Contexto
Cada portal web (`cliente` y `gestor`) está configurado en Vite con su propio `root`. Esto garantiza que:
- El bundle de producción solo contenga lo estrictamente necesario para ese portal.
- La IA trabaje en un entorno aislado cuando se le solicita modificar un portal específico.

## 5. Criterios de Aceptación (Arquitectura)
- [ ] La raíz del proyecto contiene un `package.json` con la propiedad `workspaces`.
- [ ] No existen referencias de rutas relativas complejas (ej: `../../../`) entre portales; se usa el alias `@devoluciones/compartido`.
- [ ] Cada servicio en `services/` y cada portal en `web/` tiene su propio archivo de dependencias y configuración de compilación.
