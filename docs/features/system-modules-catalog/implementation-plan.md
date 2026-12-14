# Plan de trabajo — catálogo de módulos de sistema

Documento de planificación consolidado en `main` para el catálogo de módulos de sistema Lite.

La especificación funcional y la auditoría están en [system-modules-catalog.md](./system-modules-catalog.md). Este plan no vuelve a describir módulos ni contratos: controla el cierre de decisiones y prepara su futura implementación.

## Estado

- [x] Crear rama independiente desde `main`.
- [x] Auditar la lista de plugins registrados en Bee Cuore `agente-dos`.
- [x] Inspeccionar manifiestos/dependencias de los plugins representativos y el registro de runtime.
- [x] Auditar la navegación y las secciones de configuración del frontend de referencia.
- [x] Clasificar servicios internos, módulos de sistema, superficies del host y módulos funcionales opcionales.
- [x] Proponer el catálogo inicial de Lite y sus dependencias conceptuales.
- [ ] Ratificar el catálogo v1 con el propietario del producto, incluyendo la distinción entre superficies nativas Lite y los cinco módulos oficiales opcionales del Grupo C.
- [ ] Ratificar el alcance de Activity, Notifications, Profile, Localization y Appearance.
- [ ] Fijar IDs definitivos y política de criticidad/activación.
- [ ] Contrastar los IDs propuestos con el manifiesto y los IDs reservados del motor Lite.
- [ ] Completar el inventario de pantallas y flujos que entran en la primera instalación.
- [ ] Cerrar la matriz de grants Lite sobre Bee Access/Tenant Authorization y Resource Authorization V2.
- [x] Alinear documentalmente el grafo de bootstrap con Global Account, Bee Authentication, Tenant Lifecycle, Membership Authority e Installation/Operations; falta contrato ejecutable.
- [ ] Definir la lista explícita de bootstrap de módulos nativos y sus versiones.
- [ ] Añadir criterios de aceptación a las suites de implementación de Lite.
- [ ] Implementar únicamente cuando los contratos transversales estén ratificados y exista autorización expresa.

## Fases de cierre documental

### Fase 1 — Catálogo funcional

**Estado: propuesta documentada.**

Ratificar:
- módulos/superficies incluidos en instalación limpia;
- funcionalidades aplazadas;
- límites entre host y módulos;
- pantallas mínimas de cada módulo;
- criticidad y comportamiento ante fallo.

### Fase 2 — Contratos

**Estado: pendiente.**

- Fijar IDs definitivos sin colisión con paquetes.
- Asignar capacidades requeridas y opcionales.
- Definir permisos por módulo y grants recomendados para Owner/Admin/Member/Guest.
- Definir dependencias obligatorias y opcionales.
- Declarar propietario de datos y migraciones.
- Definir si cada módulo tiene frontend, backend o ambos.
- Establecer qué módulos no pueden desactivarse.

Los contratos genéricos de manifiesto, runtime, Tenant, identidad, Files, comunicaciones, templates, Query y MCP permanecen en sus documentos canónicos y siguen la autoridad normativa de Bee Cuore V2.

### Fase 3 — Instalación limpia

**Estado: pendiente.**

Describir y posteriormente implementar un recorrido reproducible:
1. Validación de configuración.
2. Inicialización de servicios del host.
3. Bootstrap idempotente del Owner.
4. Creación/validación del Tenant y membership.
5. Carga del catálogo de módulos de sistema.
6. Resolución de dependencias y montaje.
7. Aplicación de configuración inicial.
8. Construcción de navegación por permisos y módulos disponibles.
9. Readiness global y por módulo.

La secuencia deberá alinearse con el contrato de bootstrap de Identity/Tenant/Installation; no se definirá una segunda secuencia normativa aquí.

### Fase 4 — Validación

**Estado: pendiente; no ejecutada.**

Criterios mínimos:
- instalación limpia sin Marketplace ni ZIP de terceros;
- bootstrap repetido sin duplicar Owner ni sobrescribir credenciales;
- módulos nativos protegidos contra suplantación por ZIP;
- dependencias ausentes y ciclos detectados antes de activar;
- fallo de módulo no crítico sin caída del shell;
- módulo crítico en fallo produce readiness degradado explícito;
- permisos comprobados en API y navegación;
- aislamiento del Tenant único;
- desactivación de módulos opcionales sin romper capacidades del host;
- upgrade de release con migraciones y recuperación coordinadas.

## Fuera de alcance de esta rama

- Implementar código funcional.
- Cambiar roles Lite o incorporar Super Admin.
- Crear Marketplace comercial, planes o licencias.
- Elegir proveedor cloud, broker o servicio gestionado.
- Reespecificar el motor de módulos, templates, identidad, Tenant, Files o realtime.
- Fusionar ramas feature o sincronizarlas con otras ramas.

## Criterio de salida

La feature documental estará cerrada cuando:
1. El catálogo v1 esté ratificado.
2. Cada módulo/superficie tenga alcance, propietario, permisos, dependencias y criticidad.
3. El límite entre servicios host y módulos sea inequívoco.
4. La lista de bootstrap y los IDs no contradigan el manifiesto/runtime.
5. El recorrido de instalación limpia esté alineado con los contratos existentes.
6. El índice global refleje el estado real y las decisiones pendientes.

El cierre documental no equivale a implementación ni a verificación técnica.
