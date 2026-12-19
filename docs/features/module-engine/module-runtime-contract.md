# Runtime y registro universal de módulos — contrato v1

## Estado

- **Rama:** `main` (especificación consolidada).
- **Tipo:** perfil Lite del runtime universal compartido con Bee Cuore V2; no es un runtime alternativo.
- **Depende de:** [Contrato de manifiesto v1](./module-manifest-v1.md), [ecosistema universal](../../01-architecture/module-ecosystem.md) y contratos normativos de Bee Cuore V2.
- **Estado:** especificación normativa; MOD-A1 dispone de contrato/validador TypeScript en `src/module-runtime/contracts/module-manifest.contract.ts`, pero no hay Module Registry, Capability Registry ni lifecycle conectado.
- **No implica:** que estos servicios, interfaces o endpoints estén implementados en Lite.

## 1. Objetivo

El runtime compartido es la única autoridad que convierte un artefacto validado en un módulo disponible y ejecutable. Lite aplica el mismo contrato, con su perfil de distribución y un único Tenant por instalación; no mantiene una implementación alternativa del motor. Debe normalizar los módulos incluidos con el host y los paquetes instalados, sin mantener un registro de permisos, rutas, dependencias o estados distinto para cada origen.

El runtime no es un marketplace, no decide por sí solo derechos comerciales y no confunde paquete almacenado con módulo activo.

## 2. Componentes lógicos

| Componente | Responsabilidad |
|---|---|
| Package Intake | Recibir y poner artefactos en cuarentena. |
| Manifest Validator | Validar esquema, identidad, compatibilidad y declaraciones. |
| Artifact Verifier | Comprobar inventario, digest, firma y atestación. |
| Trust Manager | Resolver confianza local, claves, expiración y revocación. |
| Dependency Resolver | Resolver grafo transitivo, rangos, ciclos y orden. |
| Module Registry | Mantener el descriptor normalizado y las releases conocidas. |
| Capability Registry | Publicar capacidades del host y registrar las que ofrece cada módulo. |
| Permission Registry | Componer permisos del núcleo y de módulos sin duplicados. |
| Lifecycle Manager | Coordinar instalación, activación, desactivación, actualización y retirada. |
| Runtime Loader | Cargar backend y frontend según transporte permitido. |
| Job Worker | Ejecutar operaciones largas con persistencia, leases y recuperación. |
| Health/Audit | Estado, errores, transiciones y trazabilidad. |

Son límites lógicos. No es obligatorio desplegar un servicio o proceso separado por cada componente en Lite.

## 3. Descriptor universal

Todo módulo registrado se representa internamente mediante un descriptor normalizado. Ningún consumidor de la plataforma debe tener que preguntar si procede de un ZIP, un módulo del sistema o un registro nativo para aplicar permisos o consultar su estado.

Campos mínimos:

| Grupo | Campos |
|---|---|
| Identidad | `moduleId`, `publisherId`, `version`, `manifestVersion`, `sourceKind` |
| Artefacto | `artifactDigest`, `releaseId`, `storageRef`, `trustDecision` |
| Compatibilidad | `edition`, `runtimeCompatibility`, `apiCompatibility`, `resolvedCapabilities` |
| Grafo | dependencias directas y transitivas, dependientes, orden |
| Seguridad | permisos declarados, grants efectivos, capacidades concedidas |
| Ejecución | backend transport, frontend transport, entrypoints validados |
| Datos | colecciones propiedad del módulo, migraciones y versión aplicada |
| Lifecycle | estado de paquete, instalación, activación y runtime |
| Salud | estado, última comprobación, error normalizado |
| Auditoría | fecha de registro, actor/origen, historial de transiciones |

`sourceKind` solo explica el origen (por ejemplo `bundled`, `package`, `local-development`). No altera el conjunto de comprobaciones.

### 3.1 Identidad y colisiones

- La clave primaria es `moduleId`, nunca nombre visible.
- Solo puede existir una release activa por `moduleId) en Lite, salvo que el diseño futuro soporte side-by-side explícitamente.
- Dos fuentes que declaren el mismo ID con distinto publicador se consideran conflicto crítico.
- Un módulo empaquetado no puede sobrescribir un módulo de sistema.
- Un módulo del sistema se registra desde una lista explícita de bootstrap del host; no se descubre importando archivos arbitrarios.
- El registro congela/copias defensivas de los descriptores para evitar mutaciones posteriores a la validación.

## 4. Estados separados

El runtime conserva dimensiones independientes y calcula el estado efectivo.

| Dimensión | Valores iniciales |
|---|---|
| Artefacto | `absent`, `received`, `quarantined`, `verified`, `stored`, `corrupted`, `revoked` |
| Confianza | `unknown`, `trusted`, `restricted`, `rejected`, `revoked` |
| Compatibilidad | `unknown`, `compatible`, `incompatible` |
| Instalación | `not_installed`, `queued`, `installing`, `installed`, `upgrading`, `uninstalling`, `failed`, `recovery_required` |
| Activación | `inactive`, `activating`, `active`, `deactivating`, `blocked` |
| Runtime | `not_loaded`, `loading`, `ready`, `degraded`, `stopped`, `failed` |
| Entitlement | `not_required`, `valid`, `missing`, `expired`, `revoked`, `unavailable` |

La UI puede resumir el estado, pero no debe persistir una segunda bandera que contradiga las dimensiones. El estado efectivo solo puede ser `active` cuando artefacto, confianza, compatibilidad, dependencias, entitlement (si aplica), instalación, activación y runtime satisfacen sus condiciones.

### 4.1 Transiciones protegidas

- Solo Lifecycle Manager cambia estado de instalación/activación.
- Solo Artifact Verifier cambia verificación del artefacto.
- Solo Trust Manager cambia la decisión de confianza.
- Solo el evaluador de entitlement cambia el derecho efectivo.
- El loader cambia estado de runtime después de cargar o detener.
- Cualquier transición se registra con actor, causa, fecha, job ID y estado anterior/nuevo.
- Un error no se traduce automáticamente en `inactive` o `not_installed`; se preserva el estado de recuperación necesario.

## 5. Registro de capacidades del host

El host publica capacidades versionadas, no objetos internos completos ni claves de configuración. El módulo declara qué necesita en el manifiesto y recibe únicamente el adaptador permitido.

### 5.1 Catálogo candidato v1

| Capacidad propuesta | Contrato funcional | Riesgo/condición |
|---|---|---|
| `identity.current-user.v1` | Identidad autenticada mínima y claims no secretos | No expone credenciales ni tokens de firma. |
| `organization.current-context.v1` | Fachada de contexto organizativo Lite derivada del contexto Tenant validado | No acepta organizationId ni tenantId arbitrarios del cliente; no sustituye al TenantUserContext. |
| `authorization.check.v1` | Consulta/guard de permisos efectivos | El handler debe ejecutar la comprobación en backend. |
| `database.module-scope.v1` | Repositorios/colecciones propiedad del módulo | No expone acceso a colecciones privadas de otros módulos. |
| `logging.module.v1` | Logger con módulo y correlación automáticos | No registra secretos ni datos sensibles. |
| `audit.write.v1` | Emisión de eventos de auditoría autorizados | El módulo no puede borrar ni alterar auditoría previa. |
| `events.publish.v1` | Publicar eventos declarados | Namespaces, payload schemas y límites. |
| `events.subscribe.v1` | Suscripción a eventos permitidos | Allowlist de topics y aislamiento de fallos. |
| `jobs.schedule.v1` | Programar trabajos durables | Actor/contexto, idempotencia, límites y revalidación al ejecutar. |
| `files.storage.v1` | Guardar/leer archivos bajo namespace del módulo | ACL, cuotas, MIME y escaneo según política. |
| `settings.module.v1` | Leer/actualizar configuración validada del módulo | Secretos mediante servicio seguro separado. |
| `navigation.contribute.v1` | Registrar rutas/menús declarados | Solo UI; no concede autorización backend. |
| `i18n.module.v1` | Registrar traducciones namespaced | No sobrescribe claves del host ni de otros módulos. |

Esta tabla es un catálogo candidato, no una lista de servicios ya disponibles. Cada capacidad se implementa y publica solo cuando tiene interfaz, validación, autorización, límites y pruebas.

#### 5.1.1 Semántica del contexto Tenant/organización

La capacidad `organization.current-context.v1` es una fachada de contexto de producto, no un selector de Tenant. El host resuelve el Tenant único, la organización vinculada, las localizaciones disponibles y la TenantMembership activa a partir de Session Authority y del contexto de ejecución común. La fachada no constituye una segunda autoridad de identidad ni de seguridad.

- El contexto de seguridad y aislamiento de datos sigue siendo `tenantId`, conforme a `tenant-model.md`.
- `organizationId` identifica la organización asociada; no sustituye al Tenant ni demuestra pertenencia.
- Ambos identificadores, cuando se expongan a un módulo, son datos de contexto de solo lectura derivados por el host.
- El módulo y el cliente no pueden elegir, sobrescribir ni elevar el contexto enviando un `tenantId` u `organizationId`.
- Las consultas y escrituras que requieren aislamiento deben aplicar el `tenantId` del contexto validado; no basta con filtrar por un identificador de organización recibido en una petición.

Esta semántica mantiene el perfil Lite de un Tenant por instalación y varias localizaciones, sin retirar ni modificar el contrato técnico de Tenant compartido con Bee Cuore.

### 5.2 Reglas del catálogo

- IDs de capacidades son globales, versionados e inmutables.
- Una capacidad incompatible se publica como nueva versión; no se cambia semántica bajo el mismo ID.
- El host mantiene allowlist explícita de capacidades soportadas.
- Una dependencia requerida desconocida bloquea instalación/activación.
- Una capacidad opcional ausente no se entrega al módulo.
- El módulo no puede pedir capacidades en runtime que no declaró.
- No se permite acceso genérico a `process.env`, MongoDB completo, filesystem, red o servidor Fastify.
- Los adaptadores reciben solo métodos/objetos necesarios, no el contexto interno completo de la aplicación.

### 5.3 Servicios de configuración heredados

Bee Cuore mantiene una allowlist de `requiredServices`/ `optionalServices` con claves como `mongoDbName`, `sessionIdSecret`, `pluginPackagePath` y credenciales de proveedores. Es útil como control de compatibilidad heredado, pero no debe ser la API pública del ecosistema.

Lite debe traducir servicios heredados a capacidades versionadas y no entregar secretos base. En particular, los módulos no reciben JWT signing secret, credenciales de base de datos, claves privadas de publicador ni rutas internas del host.

## 5.2 Query Runtime y Bee MCP Runtime obligatorios

El runtime de módulos no implementa motores de consulta ni un transporte MCP propio. Todo módulo utiliza el contrato único adoptado en [universal-query-and-mcp-runtime-contract.md](../../01-architecture/universal-query-and-mcp-runtime-contract.md), cuya autoridad normativa está en Bee Cuore V2.

- Las lecturas y escrituras de dominio pasan por Query Runtime y Domain Repository con contexto tipado, tenant scope y location scope cuando corresponda.
- Los módulos no reciben conexiones Mongo, colecciones, cursores ni pipelines raw.
- Los módulos que publican tools declaran Tool Provider Contract; Bee MCP Runtime registra y ejecuta.
- Los módulos que consumen tools usan Bee MCP Client; no conectan directamente con servidores MCP ni proveedores IA.
- Bee AI Providers conserva la propiedad de catálogo, adapters, conexiones y secretos.
- Los permisos declarados en el manifiesto no sustituyen la autorización del owner del dominio en el momento de ejecutar.

La instalación/activación de un módulo, su entitlement y la autorización de cada operación son controles distintos. La distribución Lite no crea una ruta de ejecución diferente.

## 6. Registro de permisos

El registro compone:

1. permisos del núcleo;
2. permisos declarados por módulos instalados y validados;
3. grants efectivos asignados por Owner/Admin según la política de Lite.

Reglas:

- Cada permiso pertenece a un `moduleId` y su clave empieza por ese namespace.
- Duplicados o colisiones con permisos del núcleo bloquean el registro.
- El catálogo contiene metadatos y grants por defecto; no equivale a grants efectivos.
- Los grants por defecto se aplican como propuesta inicial, no se vuelven a imponer en cada arranque.
- Cambiar un manifiesto no puede ampliar silenciosamente grants existentes.
- Los permisos sensibles requieren política de concesión explícita.
- Toda API, job y evento protegido comprueba autorización en backend.
- Un módulo no puede crear permisos para otro módulo ni elevar sus propios grants.

### 6.1 Compatibilidad de roles Lite

El contrato de manifiesto admite grants separados por edición. Lite solo reconoce los roles definidos por el modelo de producto: Owner, Admin, Member y Guest. El runtime rechaza claves de roles desconocidas para Lite o las trata según una política de migración explícita; nunca las convierte automáticamente en privilegios.

## 7. Registro frontend genérico

El frontend host consume el descriptor normalizado y solo registra navegación/rutas de módulos que estén efectivamente activos.

- No habrá ramas por IDs de módulos concretos en el router genérico.
- Las rutas y contribuciones se validan y comprueban por colisión.
- Los remotos se cargan solo desde artefactos validados y almacenamiento controlado.
- Un módulo desactivado deja de aparecer en navegación y no puede cargarse mediante URL directa.
- La autorización backend sigue siendo obligatoria.
- Las traducciones y claves de navegación tienen namespace.
- Fallos al cargar un remoto degradan ese módulo y no deben bloquear el shell.

### 7.1 Protección del contexto frontend

El código de referencia de Bee Cuore incluye un contexto de frontend que puede transportar `accessToken` a registros de módulos. Para el contrato de Lite se establece una mejora: **no pasar el bearer token bruto a un remote por defecto**.

El host debe ofrecer un cliente/API facade limitado que:
- exponga solo operaciones declaradas;
- aplique autorización backend;
- gestione credenciales en el host;
- limite origen/rutas/operaciones;
- permita revocar la sesión sin conservar tokens en el módulo;
- no exponga JWT signing secrets ni tokens de renovación.

Si una integración exige entregar un token, debe ser corto, scoped, audience-bound y justificado por una decisión de seguridad revisada. Native Federation no es sandbox y comparte el contexto JS.

## 8. Boot y orden de carga

Secuencia propuesta:

1. Inicializar configuración y servicios mínimos del host.
2. Registrar módulos de sistema desde la lista explícita.
3. Leer el registro persistente de paquetes/releases.
4. Verificar integridad, firma y confianza de cada artefacto antes de importar código.
5. Validar manifiestos y compatibilidad con el runtime actual.
6. Construir el grafo de dependencias de módulos habilitados.
7. Marcar conflictos, ausencias y ciclos sin cargar módulos afectados.
8. Calcular orden topológico determinista.
9. Preparar contextos scoped de capacidades.
10. Inicializar módulos en orden.
11. Montar rutas/hook frontend permitidos.
12. Publicar readiness por módulo y estado global del host.

Al detener el host:
- detener jobs nuevos;
- desactivar aceptación de operaciones;
- cerrar módulos en orden inverso;
- ejecutar hooks de cierre con timeout;
- preservar estados de trabajo recuperables.

Un módulo que falle al inicializar no debe impedir iniciar otros módulos independientes. Si un módulo crítico de sistema falla, el host puede entrar en modo degradado explícito según una lista de criticidad definida por el núcleo.

## 9. Aislamiento y límites reales

- Fastify encapsulation delimita rutas, decoradores y hooks, pero no aísla el proceso Node.
- Native Federation ejecuta código dentro del contexto JS del host y no es sandbox.
- Un iframe limita parte del acceso DOM/origin, pero no aísla el backend ejecutado en el host.
- Un paquete firmado sigue siendo código ejecutable y potencialmente malicioso.
- La confianza del publicador es requisito de carga cuando el backend corre in-process.
- La ejecución de terceros no confiables requiere proceso/servicio separado, identidad propia, permisos OS, límites CPU/memoria/tiempo/red y protocolo IPC autenticado.

La UI nunca debe presentar «sandboxed» por el mero hecho de usar Fastify encapsulation o Native Federation.

## 10. Criterios de aceptación

### Registro
- IDs duplicados, publicadores conflictivos y releases no inmutables se rechazan.
- Módulos de sistema no pueden ser sustituidos por paquetes.
- Los módulos nativos y empaquetados producen el mismo descriptor normalizado.
- Los descriptores no pueden mutarse después de validar.

### Capacidades y permisos
- Capacidad requerida desconocida bloquea; opcional ausente no se entrega.
- Un módulo no puede invocar una capacidad no declarada.
- No hay acceso directo a configuración/secreto del host fuera de allowlist.
- Permisos duplicados o fuera de namespace se rechazan.
- Cambios de manifiesto no amplían grants existentes silenciosamente.
- Revocar permiso se aplica en backend, incluidos jobs ya encolados al ejecutarse.

### Carga y recuperación
- Un módulo con dependencia fallida no se carga.
- Orden topológico determinista y ciclo detectado.
- Un módulo independiente sigue arrancando cuando otro no crítico falla.
- Verificación criptográfica sucede antes de import dinámico.
- Cierre se realiza en orden inverso con timeout.
- Frontend inactivo no se monta aunque se conozca su URL.
- La pérdida de sesión no deja un token reusable dentro del remote.

### Seguridad
- Pruebas intentan leer colecciones de otros módulos y deben fallar.
- Pruebas intentan acceder a `process.env`, filesystem y servicios no declarados y deben fallar según la interfaz disponible.
- El frontend no puede elevar permisos ni elegir Tenant o location scope; el host deriva y valida ambos.
- Auditoría registra operaciones y cambios de estado.

---

## 11. Evidencia Bee Cuore contrastada

Repositorio `alexandre-aparicio/bee-cuore`, rama `agente-dos` (evidencia histórica V1; solo lectura):

| Archivo | Blob SHA | Qué evidencia aporta |
|---|---|---|
| `src/core/plugin-manager.ts` | `202cc6fa97de58cf6396a79bd86d3b829869fcd6` | Registro, allowlist de servicios, contexto scoped, orden topológico, detección de dependencias/ciclos y encapsulación Fastify. |
| `src/core/native-module-registry.ts` | `a7782e1974a4b6039352ea046807a101492fc534` | Registro nativo separado, permisos, dependencias y entitlements. |
| `src/core/native-module-lifecycle.ts` | `16e88352b4693d7f29f6dddc48e6d3ac3a3c1c70` | Estado efectivo ligado a provisión, entitlement y activación por tenant. |
| `src/core/plugin-package.ts` | `58f3b68afef3708c6b4848aa118d7f609242bd83` | Validación de servicios, permisos, rutas, assets, migraciones y frontend. |
| `src/core/permission-catalog.ts` | `bb7d15b25b1b7e26252a35b818a7add2ed2655f7` | Composición del catálogo de permisos de Core y plugins. |
| `apps/web/src/app/plugins/plugin-frontend-registry.service.ts` | `349a1be8e17b56a812f2df25f46916a51541b64e` | Registro genérico de navegación y remotos. El contexto tipado incluye accessToken; Lite propone no propagarlo por defecto. |

Se han leído los archivos indicados. No se ejecutaron tests ni workflows CI en esta tarea. La presencia de código no demuestra por sí sola aislamiento de seguridad, CI verde o aceptación en producción.

---

## 12. Próximo orden de implementación

1. Ratificar contrato de manifiesto y runtime.
2. Publicar JSON Schema v1 y fixtures.
3. Implementar Capability Registry con un conjunto mínimo de servicios reales.
4. Implementar Module Registry normalizado para módulos de sistema y paquetes.
5. Componer Permission Registry con roles Lite.
6. Implementar Dependency Resolver y plan de operaciones.
7. Solo después, Package Intake, Trust Manager y Lifecycle Manager.

No se deben implementar todos los servicios candidatos de una vez. Cada capacidad entra en el catálogo soportado solo cuando tiene contrato, autorización, límites, pruebas y documentación.

## Alineación normativa V2

- [Contrato universal Query + MCP](../../01-architecture/universal-query-and-mcp-runtime-contract.md).
- [V2 — contrato universal de consultas e integración MCP](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/universal-module-data-query-and-mcp-integration-contract.md).
- [V2 — Execution Context y seguridad universal](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/execution-context-and-universal-security-enforcement.md).
- [V2 — ecosistema y runtime de módulos](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/module-ecosystem.md).

**Perfil Lite:** un Tenant por instalación, varias localizaciones dentro del Tenant, sin Control Plane ni PlatformMembership. El runtime, Query Runtime, Bee MCP Runtime, contratos de repositorio, autorización y lifecycle son compartidos. Solo varían distribución, capacidades habilitadas y derechos.

**Estado:** adopción documental de los contratos compartidos; no acredita runtime implementado ni pruebas de conformidad en Lite.


## Estado de implementación — MOD-A1

El repositorio Lite contiene el contrato TypeScript versionado y el validador estricto del manifiesto v1 en `src/module-runtime/contracts/module-manifest.contract.ts`. Esta pieza valida declaraciones JSON y devuelve una copia inmutable; no ejecuta código ni concede capacidades, permisos o entitlements. No existe aún integración con Package Intake, Module Registry o lifecycle. La implementación no está verificada por build/typecheck/tests.
