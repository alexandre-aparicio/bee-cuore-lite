# Mapa de dependencias y orden de construcción de Bee Cuore Lite

- **Rama:** `feat/implementation-roadmap`.
- **Estado:** propuesta de secuencia de implementación basada en las especificaciones documentales existentes; pendiente de ratificación.
- **Alcance:** ordenar la construcción del producto, identificar dependencias y definir un mínimo instalable. No vuelve a especificar los contratos de cada funcionalidad.
- **Límite:** este documento no acredita código implementado, pruebas ejecutadas ni decisiones tecnológicas aún abiertas.

## 1. Objetivo y reglas

Este documento convierte la arquitectura documentada en una secuencia de trabajo que permita construir Lite por incrementos verificables. Cada fase debe dejar una base utilizable por la siguiente, con contratos claros y sin introducir infraestructura que todavía no tenga un consumidor. La clasificación de producto y arquitectura sigue los cinco grupos A–E de `docs/01-architecture/v2-architecture-alignment.md`: core compartido, motores compartidos, módulos compartidos con distribución diferenciada, capacidades exclusivas de Bee Cuore y restricciones propias de Lite.

Reglas de planificación:

1. Una dependencia bloqueante debe resolverse antes de implementar el consumidor.
2. Una propuesta documental no se considera decisión ratificada por aparecer en este roadmap.
3. Cada funcionalidad conserva su especificación y plan en su rama `feat/*`; este documento solo ordena y relaciona esos trabajos.
4. No se integra una rama por el mero hecho de que su documentación esté cerrada. La integración requiere revisión, criterios de salida y autorización.
5. El primer despliegue debe ser sencillo, pero las interfaces no deben impedir evolucionar a varias instancias y servicios gestionados en AWS o Azure.
6. No se elige proveedor cloud, broker, base de datos, orquestador ni servicio de almacenamiento sin una decisión basada en requisitos y pruebas.
7. No se implementan módulos opcionales ni superficies comerciales que no formen parte del producto Lite inicial.

## 2. Mapa de dependencias

### 2.1 Dependencias de alto nivel

```mermaid
flowchart TD
    A["Baseline tecnológica y estructura del host"] --> B["Instalador y configuración"]
    A --> C["Persistencia y migraciones del core"]
    B --> D["Bootstrap coordinado"]
    C --> D
    D --> E["Identidad, sesiones y MFA"]
    D --> F["Tenant único, organización y membership"]
    E --> G["Autorización y auditoría"]
    F --> G
    G --> H["API HTTP y servicios host"]
    H --> I["Files Service"]
    G --> J["Runtime universal de módulos"]
    H --> J
    J --> K["Módulos nativos del sistema"]
    A --> L["Shell y navegación"]
    L --> M["Motor nuevo de templates"]
    J --> M
    G --> N["Comunicaciones y realtime"]
    H --> N
    C --> O["Operación: releases, backup y recuperación"]
    I --> O
    J --> O
    N --> O
    M --> P["Instalación limpia utilizable"]
    K --> P
    O --> P
```

El grafo expresa precedencias funcionales, no obliga a desarrollar cada bloque como un único paquete o proceso. Las interfaces deben permitir que los servicios internos del host permanezcan separados de los módulos nativos que presentan funciones al usuario.

### 2.2 Dependencias y límites por dominio

| Dominio | Necesita previamente | Proporciona | No debe asumir |
|---|---|---|---|
| Baseline tecnológica | Decisión de alcance Lite | Versiones compatibles, estructura y reglas de build | Que la versión observada en Bee Cuore sea automáticamente la elegida para Lite |
| Instalador/configuración | Baseline y mecanismo de persistencia | Configuración validada, secretos, diagnóstico y ciclo de arranque | Crear por su cuenta una segunda identidad o un segundo Tenant |
| Migraciones del core | Persistencia y versión del producto | Esquema actualizado, estado y recuperación | Ejecutar migraciones de módulos |
| Identidad | Configuración segura y persistencia | Cuenta, credenciales, sesiones, MFA, recuperación y revocación | Definir la organización o membership |
| Tenant/organización | Identidad disponible para asociar el Owner | Tenant único, organización y membership | Autenticar usuarios o almacenar credenciales |
| Autorización/auditoría | Identidad y contexto Tenant | Evaluación central de permisos y registro de acciones | Confiar en roles, Tenant o permisos enviados por el cliente |
| API/servicios host | Identidad, Tenant y autorización | Contratos HTTP y fachadas internas estables | Convertirse en un segundo motor de permisos |
| Files | Autorización, persistencia y configuración de almacenamiento | Metadatos, ACL, cuotas, referencias y acceso binario | Exponer rutas físicas o credenciales del proveedor |
| Runtime de módulos | Servicios host, autorización y contratos API | Registro, manifiestos, capacidades, lifecycle y ejecución común a Lite/Cuore | Reimplementar identidad, Tenant, Files o jobs; confundir disponibilidad técnica con derecho comercial |
| Módulos del Grupo C | Runtime común, servicios de dominio y resolver de capacidades/entitlements | Funcionalidad compartida con distribución/perfil/licencia por edición | Crear implementaciones o contratos paralelos para Lite |
| Capacidades de plataforma Bee Cuore | Control Plane y servicios globales | Administración multi-Tenant y comercial de plataforma | Introducir Super Organization o alta de Tenants en Lite |
| Módulos nativos | Runtime y capacidades requeridas | Superficies funcionales de administración del sistema | Ser instalables/desinstalables como paquetes de terceros |
| Shell | Identidad/contexto y navegación autorizada | Marco común de aplicación | Duplicar pantallas o reglas de negocio de módulos |
| Motor nuevo de templates | Shell, runtime de presentación y permisos | Composición y configuración visual declarativa | Modificar permisos, identidad o reglas de dominio |
| Comunicaciones/realtime | Identidad, Tenant, autorización, API y eventos | Push autorizado y señales de invalidación | Sustituir HTTP, persistencia o jobs durables |
| Operación/release/backup | Persistencia, Files, runtime y configuración | Actualización, diagnóstico, backup/restore y coordinación | Confundir rollback de contenedor con reversión de datos |

### 2.3 Bootstrap: dependencia crítica

El primer arranque coordina contratos que pertenecen a dominios diferentes:

1. El instalador valida configuración, secretos y conectividad con la persistencia.
2. El coordinador de bootstrap comprueba el estado persistido y obtiene exclusión para evitar dos inicializaciones concurrentes.
3. Identidad crea la primera cuenta con `OWNER_USERNAME` y `OWNER_PASSWORD` solo si todavía no existe.
4. Tenant crea el Tenant único, la organización inicial y la membership Owner vinculada a esa cuenta.
5. Autorización aplica la política inicial Owner y registra el evento de bootstrap.
6. El coordinador registra la finalización de forma durable y libera la exclusión.

El proceso debe ser idempotente: un reinicio no recrea ni sobrescribe credenciales, no duplica organización/membership y no deja una instalación parcialmente inicializada que pueda aceptar escrituras como si estuviera lista. La garantía transaccional exacta depende de la persistencia elegida y debe ratificarse antes de implementar.

No se crea un segundo tipo de usuario privilegiado llamado Super Admin. Los roles Lite documentados son Owner, Admin, Member y Guest.

## 3. Orden propuesto de construcción

Las fases indican el orden recomendado de implementación. Las tareas documentales ya realizadas no se cuentan como implementación.

### Fase 0 — Cierre de decisiones y preparación del repositorio

**Objetivo:** evitar comenzar código sobre contratos incompatibles o decisiones implícitas.

- Ratificar el catálogo de módulos nativos v1 y separar módulos, servicios internos y superficies del shell conforme a los Grupos A–E de V2.
- Identificar los módulos del Grupo C y cerrar para cada edición su distribución, perfil de capacidades, entitlement, activación y administración, sin duplicar implementación ni contratos.
- Ratificar bootstrap coordinado, garantías de idempotencia y recuperación.
- Cerrar baseline tecnológica de Lite a partir de `docs/00-product/technology-stack.md`, contrastándola con el entorno real de desarrollo/despliegue antes de fijar versiones.
- Decidir la persistencia inicial y sus capacidades transaccionales/índices, sin asumir automáticamente MongoDB por ser la referencia auditada.
- Cerrar contrato mínimo de configuración, secretos, logging, health/readiness y migraciones del core.
- Acordar versionado HTTP, validación runtime y envelope de error mínimo antes de publicar APIs consumidas por módulos.
- Definir estructura de repositorio, build, pruebas y CI como parte del trabajo de implementación; no se presupone que ya estén configurados.

**Salida:** decisiones bloqueantes registradas y criterios de aceptación medibles. No requiere elegir todavía un proveedor cloud ni un broker.

### Fase 1 — Host mínimo, instalador y persistencia

**Objetivo:** disponer de un proceso arrancable y operable antes de añadir producto.

- Estructura del backend y frontend, configuración por entorno y validación de secretos.
- Conexión a persistencia y repositorios iniciales.
- Health/readiness y cierre ordenado.
- Coordinador de migraciones del core, con estado, checksum, exclusión y recuperación.
- Instalador inicial y diagnóstico de configuración.
- Entorno local reproducible y primera imagen/paquete ejecutable.

**Salida:** instalación técnica limpia que arranca, informa correctamente de su estado y puede aplicar/consultar migraciones. Todavía no es una instalación funcional para usuarios.

### Fase 2 — Identidad, Tenant y bootstrap coordinado

**Objetivo:** crear de forma segura la primera instalación utilizable.

Orden interno:
1. Modelo de cuenta y credenciales.
2. Login, sesiones persistidas, refresh/revocación y cierre de sesión.
3. MFA TOTP y recuperación de cuenta.
4. Modelo Tenant único, organización y membership.
5. Coordinador de bootstrap Owner + Tenant + organización + membership.
6. Contexto autenticado derivado en servidor.

**Salida:** instalación limpia con un Owner autenticable, contexto organizativo único y reinicios idempotentes. Deben probarse carreras de primer arranque, credenciales existentes, revocación y aislamiento.

### Fase 3 — Autorización, auditoría y API base

**Objetivo:** establecer las reglas de seguridad que utilizarán todas las funcionalidades posteriores.

- Catálogo inicial de permisos y evaluación central.
- Roles Owner, Admin, Member y Guest.
- Políticas de acceso a recursos y comprobación en el servidor.
- Auditoría de acciones relevantes, cambios de permisos y operaciones sensibles.
- Convenciones HTTP, validación runtime, errores, paginación e idempotencia selectiva.
- Cliente HTTP frontend gestionado por el host; no propagar secretos de sesión a módulos.

**Salida:** endpoints y servicios base protegidos por políticas consistentes, con pruebas negativas de acceso y aislamiento Tenant.

### Fase 4 — Shell y configuración esencial

**Objetivo:** ofrecer una interfaz de administración estable para operar el sistema.

- Shell autenticado, navegación y estados de carga/error.
- Perfil y seguridad de cuenta.
- Organización y gestión de usuarios/memberships.
- Gestión de roles/permisos según el catálogo ratificado.
- Configuración general y preferencias esenciales.
- Diagnóstico/estado de instalación accesible a roles autorizados.

La presentación inicial puede usar una composición fija mínima. El motor de templates no debe bloquear el primer login ni el acceso a seguridad/configuración.

**Salida:** Owner puede entrar, administrar la organización, usuarios, seguridad y configuración básica sin depender de módulos opcionales.

### Fase 5 — Runtime universal y módulos de sistema v1

**Objetivo:** convertir las funciones extensibles en módulos gobernados por un único runtime.

Orden:
1. Manifiesto y validación de identidad/compatibilidad.
2. Registro y catálogo de módulos nativos incluidos.
3. Capacidades host y autorización de cada operación.
4. Lifecycle, activación y disponibilidad.
5. Registro de módulos frontend y navegación.
6. Instalación/actualización de paquetes solo cuando el flujo base sea seguro.
7. Jobs y migraciones de módulos mediante los contratos ya definidos.

Construir primero las superficies/módulos nativos imprescindibles para administrar Lite, no todo el catálogo propuesto de una sola vez. Candidatos iniciales, sujetos a ratificación: organización, usuarios, acceso, módulos, configuración y seguridad. Perfil, localización, apariencia, notificaciones y actividad pueden incorporarse en incrementos posteriores según dependencias y alcance real. Los módulos de negocio del Grupo C (Documents, Contacts, Devices, MCP, AI Providers y otros) no se convierten en módulos nativos de administración ni se implementan de nuevo: se distribuyen según el perfil Lite y los entitlements aprobados. MCP y Devices requieren licencias específicas en Lite; AI Providers no queda habilitado por esas licencias.

**Salida:** un módulo nativo puede registrarse, recibir solo las capacidades autorizadas y presentar su interfaz sin duplicar servicios del host.

### Fase 6 — Files Service

**Objetivo:** proporcionar almacenamiento de archivos seguro y reutilizable.

- Servicio de dominio y metadatos separados del adaptador binario.
- ACL, cuotas, límites, validación de contenido y referencias opacas.
- Adaptador local para primera instalación.
- Contrato intercambiable para object storage futuro.
- Integridad, eliminación, reconciliación y observabilidad.
- Pruebas de aislamiento y consistencia metadatos/bytes.

**Salida:** módulos autorizados pueden guardar y recuperar archivos mediante la fachada del host sin conocer rutas físicas ni credenciales del almacenamiento.

Files puede desarrollarse en paralelo con partes del runtime una vez que autorización, persistencia y configuración estén estables; su integración con módulos depende de la capacidad `files.storage.v1`.

### Fase 7 — Motor nuevo de templates

**Objetivo:** permitir cambiar la presentación sin rehacer las funcionalidades.

- Integración con el shell y el registro de superficies.
- Manifiestos, targets y composición declarativa.
- Componentes compartidos, tokens y modos visuales.
- Configuración de header/sidebar y páginas permitidas.
- Preview, confirmación/cancelación y persistencia.
- Permisos de edición y límites de personalización.

Se implementa sobre el motor nuevo de Bee Cuore documentado en su feature. No se crea un renderer paralelo ni se convierte el template en propietario de reglas de negocio.

**Salida:** cambiar la plantilla modifica la presentación de las superficies soportadas sin alterar rutas, permisos ni datos de dominio.

### Fase 8 — Comunicaciones y realtime

**Objetivo:** añadir actualizaciones push solo donde aporten valor.

- HTTP sigue siendo el canal de comandos y consultas.
- SSE como propuesta v1 para push unidireccional.
- Snapshot HTTP para sincronización y recuperación.
- Tickets breves, de un solo uso, ligados a sesión y contexto.
- Revocación, límites, reconexión y cierre ordenado.
- Adaptador compartido antes de soportar varias instancias.
- Outbox solo para eventos durables con efectos downstream recuperables.

No implementar mensajería en tiempo real ni WebSocket genérico sin un caso de uso funcional aprobado.

**Salida:** una vista autorizada recibe señales y recupera el estado por HTTP; la caída del canal push no bloquea operaciones principales.

### Fase 9 — Operación completa y preparación cloud

**Objetivo:** hacer que el producto pueda actualizarse y recuperarse con garantías.

- Manifiestos inmutables de release y verificación de integridad/procedencia.
- Flujo controlado de actualización y migraciones del core.
- Backup coordinado de base de datos, archivos, paquetes, configuración y secretos.
- Restore drill real en instalación aislada.
- Jobs/workers multi-instancia, leases y scheduler cuando haya casos reales.
- Adaptadores compartidos para almacenamiento, eventos y coordinación según necesidad.
- Observabilidad, métricas, logs, alertas y runbooks.
- Pruebas de despliegue con más de una instancia antes de declarar soportado ese modo.

La primera instalación puede ejecutarse con Compose en un único host. La arquitectura debe permitir evolucionar hacia AWS o Azure, pero no se introduce Kubernetes ni servicios gestionados hasta que el perfil de carga y operación lo justifique.

**Salida:** actualización y restauración demostradas; límites y requisitos del despliegue single-instance y multi-instance explícitos.

## 4. Mínimo instalable y mínimo operativo

Conviene distinguir tres hitos, para no llamar «producto mínimo» a una instalación que solo arranca.

| Hito | Incluye | No incluye |
|---|---|---|
| Mínimo técnico | Instalador, configuración, persistencia, migraciones, health/readiness y logs | Administración funcional de usuarios |
| Mínimo funcional | Bootstrap Owner, login/MFA, Tenant/organización, autorización, shell, usuarios, seguridad y configuración básica | Marketplace, mensajería, módulos de negocio y cloud multi-instancia |
| Mínimo operativo | Lo anterior más release verificable, backup coordinado, restauración probada, diagnóstico y procedimientos de actualización | Alta disponibilidad multi-región o escalado automático no probado |

**Criterio recomendado para declarar una primera versión instalable:** alcanzar el mínimo funcional y disponer de un procedimiento de backup/restore probado antes de tratarla como una instalación que pueda custodiar datos reales.

## 5. Trabajo paralelo y límites de integración

Una vez cerradas las interfaces de Fases 1–3, algunos trabajos pueden avanzar en paralelo:

- Files puede diseñar/implementar su adaptador después de estabilizar persistencia, autorización y configuración.
- Templates puede desarrollar componentes y editor con datos de prueba, pero la integración final depende del shell y runtime.
- Comunicaciones puede definir adaptadores y pruebas de contrato; el transporte de producción depende de identidad, autorización y API.
- Módulos nativos pueden desarrollarse por separado cuando el runtime publique sus capacidades estables.
- Operación puede preparar release/backup en paralelo, pero la cobertura completa requiere conocer todos los almacenes y secretos reales.

No se deben integrar ramas de feature directamente entre sí para resolver dependencias. Se deben acordar contratos y, cuando sea necesario, usar ramas de integración controladas o PRs revisables. `main` conserva la documentación global y solo recibe código cuando exista una decisión explícita de integración.

## 6. Puertas de calidad entre fases

Ninguna fase se considera terminada solo porque compile o porque su documentación esté completa. Como mínimo:

1. **Contrato:** entradas, salidas, errores, permisos, ownership y dependencias revisados.
2. **Pruebas unitarias:** reglas locales, validaciones y estados límite.
3. **Pruebas de integración:** persistencia, autorización, aislamiento y fallos entre componentes.
4. **Pruebas de seguridad:** acceso denegado por defecto, no elevación de Tenant/rol y ausencia de secretos en cliente/logs.
5. **Operación:** migración, reinicio, readiness, cierre y recuperación cuando corresponda.
6. **Evidencia:** commit SHA, comandos ejecutados, resultado real y límites de cobertura.

No se marcará «implementado y verificado» sin evidencia de ejecución identificable. La inspección estática de Bee Cuore sirve como referencia, no como prueba de Lite.

## 7. Decisiones que bloquean el inicio de implementación

| Decisión | Motivo | Cuándo debe cerrarse |
|---|---|---|
| Catálogo y alcance de módulos nativos v1 | Determina pantallas, permisos y dependencias | Antes de Fase 4–5 |
| Matriz A–E y distribución de módulos Grupo C | Evita duplicar módulos y confundir disponibilidad con entitlement | Antes de integrar cada módulo del Grupo C |
| Baseline tecnológica y persistencia inicial | Afecta repositorios, transacciones, migraciones y despliegue | Antes de Fase 1 |
| Contrato de bootstrap e idempotencia | Evita duplicar Owner/Tenant o dejar instalaciones parciales | Antes de Fase 2 |
| Catálogo inicial de permisos | Afecta API, módulos y UI | Antes de Fase 3 |
| Convenciones API/versionado/errores | Evita SDKs y clientes incompatibles | Antes de publicar APIs de módulos |
| Contrato Files Service y adaptadores | Permite módulos independientes del proveedor | Antes de integrar consumidores de Files |
| Contrato de activación de módulos nativos | Determina lifecycle y disponibilidad | Antes de Fase 5 |
| Alcance de templates v1 | Evita que el editor bloquee el shell | Antes de Fase 7 |
| Casos realtime v1 | Evita construir transporte sin consumidor | Antes de Fase 8 |
| Política backup/restore y release | Necesaria para custodiar datos y actualizar | Antes de producción |

## 8. Decisiones que pueden aplazarse

No bloquean el mínimo funcional mientras se mantengan interfaces adecuadas:

- proveedor cloud concreto AWS/Azure;
- Kubernetes u otro orquestador;
- Redis, broker o tecnología de pub/sub;
- proveedor de object storage;
- estrategia de alta disponibilidad y multi-región;
- escalado automático y dimensionamiento final;
- Marketplace público; la distribución/licenciamiento de módulos del Grupo C puede existir sin incorporar un Marketplace completo a Lite;
- mensajería, presencia y WebSocket;
- módulos opcionales no necesarios para administrar la instalación.

Aplazar una selección no significa ignorar el requisito: significa conservar un port/adaptador y definir los criterios para decidir cuando exista evidencia suficiente.

## 9. Relación con la documentación existente

Este roadmap no sustituye ni copia las especificaciones. Sus fuentes normativas son:

- Tecnología: `docs/00-product/technology-stack.md`.
- Tenant y roles: `docs/01-architecture/tenant-model.md` y `docs/01-architecture/users-roles-and-permissions.md`.
- Identidad: `docs/01-architecture/identity-and-accounts.md`.
- Ecosistema: `docs/01-architecture/module-ecosystem.md`.
- Manifiesto/runtime: `docs/features/module-engine/`.
- Templates: `docs/features/template-engine/template-engine-architecture.md`.
- Instalación/operación: `docs/features/installation-operations/installation-operations-architecture.md`.
- Comunicaciones: `docs/features/communications-realtime/communications-realtime-architecture.md`.
- API/SDK: `docs/features/api-and-sdk-contracts/api-and-sdk-architecture.md`.
- Catálogo de módulos: `docs/features/system-modules-catalog/system-modules-catalog.md`.
- Alineación de ediciones y clasificación A–E: `docs/01-architecture/v2-architecture-alignment.md`.

Los documentos de feature conservan el detalle y el estado de sus decisiones. Si se modifica un contrato, debe actualizarse su documento propietario y revisarse el impacto sobre este mapa; no se debe mantener una segunda copia normativa aquí.

## 10. Estado y siguiente paso

**Estado actual:** roadmap propuesto. La arquitectura documental está avanzada y ha pasado una revisión estática global de coherencia, pero no existe evidencia de implementación de Lite derivada de este documento.

Siguiente paso recomendado:
1. Ratificar el catálogo de módulos nativos y el alcance del mínimo funcional.
2. Cerrar baseline tecnológica/persistencia y contrato de bootstrap.
3. Convertir Fase 0 en una lista de decisiones aprobadas.
4. Solo entonces iniciar Fase 1 en una rama de implementación separada de las ramas documentales.

No se han ejecutado builds, tests, CI, migraciones, instalaciones, backups ni restores al redactar este roadmap.
