# SimpleCRM

Aplicación web de gestión de clientes (CRM) construida con **Angular 20**, **TypeScript**, **RxJS** y **Tailwind CSS v4**. Permite administrar clientes, oportunidades y notas, monitorear métricas del embudo comercial en tiempo real y alternar en caliente entre **LocalStorage** e **IndexedDB** como motor de persistencia.

## Funcionalidades

- **Dashboard interactivo (`/dashboard`)**
  - KPIs calculados dinámicamente desde el almacenamiento activo: total de clientes y altas de los últimos 30 días, oportunidades activas y valor del pipeline, clientes en negociación, cierres y tasa de conversión.
  - Resumen del embudo comercial por etapa (`Lead`, `Contactado`, `Negociación`, `Cerrado`).
  - Top 4 oportunidades por valor y listado de clientes recientes.
- **Gestión de clientes (`/clients`)**
  - Búsqueda con _debounce_ (300 ms) y filtro por empresa.
  - Filtros combinables por estado (`Lead`, `Contactado`, `Negociación`, `Cerrado`) y origen (`Web`, `Linkedin`, `Referido`, `Otro`).
  - Ordenamiento ascendente/descendente por fecha, nombre o estado.
  - Paginación con selector de registros por página (`5`, `10`, `20`, `50`) y estados de carga tipo _skeleton_.
- **Detalle de cliente (`/clients/:id`)**
  - Información de contacto, empresa y cargo opcional.
  - Indicador visual del avance en el embudo comercial.
  - Valor total de oportunidades, próxima fecha estimada de cierre e historial de notas.
- **Creación y edición (`/clients/new`, `/clients/:id/edit`)**
  - Formulario reactivo con validaciones de nombre, correo, teléfono, empresa, estado, valor de oportunidad y origen.
  - Actualizaciones basadas en diferencias (_diff-based updates_) que solo envían los campos modificados y avisan si no hubo cambios.
- **Almacenamiento intercambiable en caliente**
  - Selector en la barra lateral para cambiar entre `LocalStorage` e `IndexedDB` sin recargar la aplicación, actualizando automáticamente las vistas activas.
- **Diseño responsivo en tema oscuro**
  - Barra lateral fija en escritorio y menú deslizable (_drawer_) en móvil.
  - Vista de tabla en pantallas grandes y tarjetas adaptadas en dispositivos móviles.

## Stack tecnológico

- **Framework:** Angular 20 (componentes _standalone_, `ChangeDetectionStrategy.OnPush`, _lazy loading_ por ruta y flujo de control moderno `@if` / `@for` / `@let`)
- **Lenguaje:** TypeScript 5.9 (modo estricto y alias `@/*`)
- **Reactividad:** RxJS 7.8
- **Estilos:** Tailwind CSS v4 + SCSS
- **Calidad de código:** Biome (formateo, organización de imports y linting) + Angular ESLint (reglas de Angular, TypeScript y accesibilidad en plantillas)
- **Pruebas:** Karma + Jasmine
- **Gestor de paquetes:** pnpm

## Estructura del proyecto

```text
src/app/
├── core/
│   ├── services/
│   │   └── storage-mode.service.ts          # Estado reactivo del motor de almacenamiento activo
│   └── tokens/
│       └── customer-repository.token.ts
├── features/
│   ├── dashboard/
│   │   ├── services/dashboard.service.ts    # Cálculo reactivo de métricas y pipeline
│   │   └── dashboard.{ts,html,scss}
│   └── clients/
│       ├── models/client.model.ts           # Modelos Client, ClientNote, ClientOpportunity
│       ├── presentation/
│       │   ├── client-list/                 # Listado paginado, filtros y vista móvil/escritorio
│       │   ├── client-detail/               # Vista de detalle del cliente
│       │   └── client-form/                 # Formulario reactivo de creación y edición
│       ├── repositories/
│       │   ├── client.repository.ts         # Contrato ClientRepository y token CLIENT_REPOSITORY
│       │   ├── switchable.client.repository.ts    # Delegación dinámica según el modo activo
│       │   ├── localstorage.client.repository.ts  # Adaptador para LocalStorage
│       │   ├── indexeddb.client.repository.ts     # Adaptador para IndexedDB
│       │   └── client-repository.helpers.ts       # Filtrado, ordenamiento, paginación y normalización
│       └── services/
│           ├── get-clients.service.ts       # Estado paginado y filtros reactivos
│           ├── get-client-by-id.service.ts  # Consulta reactiva por ID
│           └── save-client.service.ts       # Creación y edición con refresco del listado
├── mocks/
│   └── mock-clients.ts                      # Dataset inicial de 20 clientes de ejemplo
└── shared/
    ├── components/status-badge/             # Etiqueta reutilizable de estado del cliente
    ├── pipes/initials.pipe.ts               # Pipe para iniciales de avatar
    └── types/paginated-result.ts            # Tipo genérico PaginatedResult<T>
```

### Arquitectura de persistencia

El acceso a datos está desacoplado mediante el patrón **Repositorio** usando el token de inyección `CLIENT_REPOSITORY`, provisto por `SwitchableClientRepository`:

- **LocalStorage (`LocalStorageClientAdapter`):** persiste los clientes en la clave `crm.clients`.
- **IndexedDB (`IndexedDbClientAdapter`):** utiliza la base de datos `simple-crm-db` con los _object stores_ `clients` (índices por `email` y `status`) y `meta`.
- **Preferencia activa (`StorageModeService`):** guarda el modo seleccionado (`localStorage` o `indexedDb`) en la clave `crm.storage.mode` de `localStorage`.
- **Datos iniciales y latencia simulada:** ambos adaptadores precargan automáticamente 20 clientes de prueba la primera vez que se usan y simulan una latencia de `350 ms` para reflejar estados de carga reales en la interfaz.

## Rutas de la aplicación

| Ruta                | Descripción                                                       |
| ------------------- | ----------------------------------------------------------------- |
| `/dashboard`        | Resumen general con KPIs, embudo y oportunidades destacadas       |
| `/clients`          | Listado paginado de clientes con búsqueda, filtros y ordenamiento |
| `/clients/new`      | Formulario para registrar un nuevo cliente                        |
| `/clients/:id`      | Detalle completo de un cliente, sus oportunidades y notas         |
| `/clients/:id/edit` | Edición de un cliente existente                                   |

## Primeros pasos

### Requisitos

- [Node.js](https://nodejs.org/) (v20 o superior recomendado)
- [pnpm](https://pnpm.io/)

### Instalación y ejecución

```bash
# 1. Instalar dependencias
pnpm install

# 2. Iniciar el servidor de desarrollo
pnpm start
```

Abre `http://localhost:4200/` en tu navegador. La aplicación se recargará automáticamente al modificar archivos fuente.

## Scripts disponibles

| Comando             | Descripción                                                     |
| ------------------- | --------------------------------------------------------------- |
| `pnpm start`        | Inicia el servidor de desarrollo (`ng serve`)                   |
| `pnpm build`        | Compila la aplicación para producción en `dist/`                |
| `pnpm watch`        | Compila en modo desarrollo observando cambios                   |
| `pnpm test`         | Ejecuta las pruebas unitarias con Karma y Jasmine               |
| `pnpm format`       | Formatea el proyecto con Biome                                  |
| `pnpm format:check` | Verifica el formato sin modificar archivos                      |
| `pnpm lint`         | Ejecuta Angular ESLint y Biome lint                             |
| `pnpm lint:fix`     | Corrige automáticamente problemas de linting                    |
| `pnpm lint:angular` | Ejecuta únicamente `ng lint`                                    |
| `pnpm lint:biome`   | Ejecuta únicamente `biome lint .`                               |
| `pnpm check`        | Ejecuta la verificación completa (Biome check + Angular ESLint) |
| `pnpm check:fix`    | Aplica correcciones automáticas de formato y linting            |
