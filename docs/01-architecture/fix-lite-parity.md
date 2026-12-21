# FIX LITE — Plan de cierre de paridad funcional con Bee Cuore V2


> **Seguimiento obligatorio:** el orden global de trabajo Fases 0–8 se rige por el [TODO maestro de auditoría e implementación](https://github.com/alexandre-aparicio/Bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-0-8-master-checklist.md). El estado detallado de Fase 1 se rige por el [TODO maestro de Fase 1](./lite-cuore-parity/phase-1-master-checklist.md), y Fase 2 por su [TODO maestro](./lite-cuore-parity/phase-2-master-checklist.md). Antes de continuar, actualizar los TODO aplicables y no marcar como hecho nada que no tenga código y evidencia.

- **Estado:** activo; primer bloque de correcciones iniciado.
- **Rama de Lite:** `main`.
- **Referencia normativa:** Bee Cuore `v2`.
- **Repositorios:** independientes. Lite no importa, comparte ni ejecuta el core de Cuore; replica contratos y capacidades comunes con implementación propia.
- **Última base inspeccionada:** Lite `7c9c5fc81daf53797ea88beefe1c9c6884724290`; Cuore V2 `01f57487502a58d8c510543a5659f8d81b786bde`.
- **Regla de avance:** cada punto se cierra con cambio de código, evidencia estática y, cuando se autorice, verificación de ejecución. No se marcará como completado por añadir documentación.

## 1. Contrato de edición que no se debe romper

1. Lite es una instalación independiente y monoinquilino: exactamente un Tenant por instalación.
2. Ese Tenant es la única organización conceptual de Lite. No crear entidad `Organization` ni `CustomerCompany` separada.
3. El Tenant inicial se llama exactamente `tenant`; su nombre puede cambiarse después.
4. Existe un único Owner inicial del Tenant. No existen Owners por Location.
5. Lite no incorpora Platform Identity, Platform Membership, Super Organization, Control Plane ni el registro público de Super Empresa de Cuore.
6. Locations pertenecen al Tenant único. Su modelo físico y sus transferencias siguen bloqueados hasta aprobación explícita; no inventar entidades ni permisos.
7. Dashboard y Public son superficies obligatorias. Ambas ediciones mantienen los contratos comunes del Template Runtime, con contexto de ejecución distinto.
8. Cuore y Lite mantienen repositorios y runtimes separados. La paridad se demuestra comparando contratos, comportamiento y criterios de aceptación; nunca por una supuesta dependencia de core compartido.

## 2. Backlog numerado de cierre

Los puntos siguientes son el backlog normativo de Lite. El estado se actualiza únicamente después de inspeccionar o modificar el código correspondiente.

### Bloque A — Seguridad, autenticación y sesiones

- [ ] **A01 — Proxy de confianza configurable.** Añadir configuración explícita de proxies de confianza. No confiar en `X-Forwarded-*` por defecto. El mismo conjunto de proxies debe gobernar protocolo, host e IP cliente. La instalación directa sin proxy debe seguir funcionando.
- [ ] **A02 — Cookies seguras detrás de TLS proxy.** Calcular `Secure` a partir del protocolo externo solo cuando la conexión procede de un proxy configurado como confiable. Mantener `HttpOnly`, `SameSite=Lax`, `Path=/`, expiración y alcance host-only.
- [ ] **A03 — Validación same-origin uniforme.** Unificar login, logout y mutaciones autenticadas por cookie. Comparar origen completo con el origen objetivo confiable; no aceptar `Origin: null`, subdominios parecidos ni ausencia de origen como prueba de confianza. Para Bearer explícito, conservar el contrato API sin convertirlo en bypass de autorización.
- [ ] **A04 — Respuestas de autenticación no cacheables.** Aplicar `Cache-Control: no-store` a login, logout, sesión y respuestas que contengan identidad o estado de autenticación.
- [ ] **A05 — Un único transporte de sesión de navegador.** La cookie HttpOnly será el transporte de sesión del navegador. Auditar clientes/SDK antes de retirar `accessToken` del JSON de login; no mantener dos transportes incompatibles ni exponer el token a JavaScript sin necesidad documentada.
- [ ] **A06 — Endpoint de sesión actual.** Implementar `GET /auth/session` con estado autenticado/no autenticado y contexto mínimo del Tenant y membership. No devolver el token ni datos internos.
- [ ] **A07 — Rate limiting real por cliente.** Usar IP cliente solo después de configurar proxies de confianza. Definir límites separados para login y endpoints sensibles, limpieza acotada de estado y comportamiento distribuido documentado para despliegues con varias réplicas.
- [ ] **A08 — Ciclo de credenciales.** Incorporar cambio de contraseña autenticado, revalidación de contraseña actual, revocación de sesiones tras cambio y recuperación segura del Owner. No registrar contraseñas ni tokens.
- [ ] **A09 — Ciclo de sesión.** Incorporar revocación por sesión/principal, expiración coherente con cookie, rotación/reautenticación cuando corresponda y protección contra replay si se añade refresh. No introducir refresh tokens hasta tener almacenamiento y rotación atómicos.
- [ ] **A10 — Contrato de autorización privado.** Elegir y aplicar un mecanismo uniforme para rutas privadas (cookie de navegador con same-origin o Bearer de cliente). Todas las rutas deben resolver el mismo ExecutionContext y membership; ninguna ruta puede confiar en IDs de Tenant enviados por el cliente.

### Bloque B — Identidad, membership y permisos

- [ ] **B01 — Roles canónicos.** Alinear tipos, validadores, rutas y UI. Owner/Admin/Manager/Member/Guest/Custom solo se conservarán si cada rol tiene política real; eliminar tipos huérfanos o implementar su contrato. Lite mantiene un solo Owner.
- [ ] **B02 — Owner inmutable y único.** Garantizar atómicamente un único Owner activo del Tenant. Ninguna ruta ordinaria puede degradar, suspender o eliminar al último Owner.
- [ ] **B03 — Autorización por acción/recurso.** Sustituir comprobaciones dispersas por catálogo de permisos y evaluación común. La autenticación o el rol por sí solos no autorizan acceso a cualquier recurso.
- [ ] **B04 — Invitaciones y ciclo de miembros.** Completar alta, invitación, aceptación, suspensión, revocación y auditoría de miembros, o declarar explícitamente qué operaciones quedan fuera de Lite.
- [ ] **B05 — MFA de cuentas Tenant.** Definir y ejecutar MFA para cuentas Tenant. No copiar MFA de plataforma de Cuore: Lite no tiene identidad de plataforma.

### Bloque C — Dashboard, Public y Template Runtime

- [ ] **C01 — Dashboard real.** Sustituir la página demo por shell funcional y composición de módulos/páginas autorizadas. Mantener navegación derivada del manifest y componente reutilizable.
- [ ] **C02 — Login integrado.** Añadir `/login` de Lite, estados de sesión, retorno seguro y ausencia de flashes/redirects incorrectos.
- [ ] **C03 — Sitio público administrable del Tenant.** Crear autoridad Lite propia para borradores, publicación versionada, SEO, dominio/canonical y resolución del Tenant único. No reutilizar el Public Site Registry de Super Empresa de Cuore.
- [ ] **C04 — SSR y caché pública.** Implementar proyección pública inmutable, caché L1/L2 o equivalente ligero, invalidación durable y headers de cache/version. No cachear contenido privado.
- [ ] **C05 — Locale en renderer.** Añadir locale explícito y seguro al renderer HTML y propagarlo desde la superficie/edición, manteniendo el contrato común.
- [ ] **C06 — Scope del browser runtime.** Pasar el scope de instalación/Tenant a inicialización del runtime para que preferencias de tema/plantilla no colisionen ni queden sin persistir.
- [ ] **C07 — Composición persistente.** Persistir y versionar composiciones publicadas; validar manifest, componentes, props, slots y superficie en escritura y lectura.
- [ ] **C08 — Paridad visual/funcional de plantillas.** Mantener Aura, Aura Unstyled y Obsidian, CSS personalizado, menú adaptable por manifest y componentes reutilizables para Dashboard y Public.

### Bloque D — Servicios comunes de dominio y plataforma de módulos

- [ ] **D01 — Location Authority (bloqueado por decisión).** No implementar hasta aprobar modelo, cardinalidad, permisos, scope y transferencia. Mantener explícita la ausencia.
- [ ] **D02 — Identity/Parties/Relationships.** Definir identidad de personas/partes y relaciones entre módulos con ownership y aislamiento del Tenant.
- [ ] **D03 — Query Runtime universal.** Implementar contrato común para consultas de módulos, validación, autorización, límites, paginación y trazabilidad.
- [ ] **D04 — Bee MCP Runtime.** Unificar invocación MCP de módulos y proveedores bajo el ExecutionContext; aplicar permisos, límites de plan donde proceda, secretos y auditoría.
- [ ] **D05 — Module Runtime.** Completar descubrimiento, manifiestos, ciclo de vida, activación, dependencias, permisos, compatibilidad y aislamiento de módulos.
- [ ] **D06 — Eventos, Outbox y Durable Jobs.** Implementar entrega durable, idempotencia, reintentos, dead-letter y contexto autorizado. No resolverlo con timers locales.
- [ ] **D07 — Auditoría de seguridad y operaciones.** Registrar cambios críticos de identidad, permisos, credenciales, publicación y módulos con actor, scope, resultado y correlación.
- [ ] **D08 — Catálogo de módulos oficiales.** Integrar módulos de sistema con contratos de activación/licencia compatibles con Lite, sin introducir Control Plane multitenant.

### Bloque E — Reconciliación y aceptación

- [ ] **E01 — Reconciliar documentos normativos.** Corregir documentos Lite que describen Organization/CustomerCompany separada, usernames, ausencia de runtime o arquitectura compartida. Este documento FIX prevalece hasta que cada fuente sea actualizada.
- [ ] **E02 — Matriz de paridad por requisito.** Para cada contrato común, registrar ruta/fichero Cuore, ruta/fichero Lite, diferencia aprobada y evidencia.
- [ ] **E03 — Auditoría de seguridad.** Revisar cada ruta, cookie, proxy, CORS/origin, rate limit, sesión, membership y autorización.
- [ ] **E04 — Auditoría de superficies.** Verificar Dashboard, Login y Public en sus tres dimensiones: render, autorización y persistencia/publicación.
- [ ] **E05 — Auditoría de módulos y datos.** Verificar ownership, Query, MCP, Jobs, Outbox y permisos en cada módulo.
- [ ] **E06 — Gate de cierre.** No declarar paridad global hasta que todos los puntos aplicables estén implementados y verificados. Los puntos bloqueados por decisión deben permanecer explícitamente excluidos, no contarse como terminados.

## 3. Estado del primer bloque de implementación

### A01 — Proxy de confianza configurable
- **Estado:** implementado en código; pendiente de verificación de ejecución.
- **Cambio aplicado:** `BEE_TRUSTED_PROXIES` acepta una lista explícita de IP/CIDR y se pasa a Fastify. Sin configuración, `trustProxy` permanece desactivado.
- **Criterio de aceptación:** `request.protocol`, `request.hostname` y `request.ip` solo reflejan cabeceras reenviadas cuando la conexión inmediata coincide con un proxy configurado.

### A02 — Cookies seguras detrás de TLS proxy
- **Estado:** implementado en código mediante `request.protocol` derivado solo de proxies confiables; pendiente de verificación de ejecución.
- **Criterio de aceptación:** login y logout emiten `Secure` bajo HTTPS externo confiable y nunca lo deducen de cabeceras reenviadas no confiables.

### A03 — Validación same-origin uniforme
- **Estado:** implementado en login, logout con cookie, cambio de contraseña, mutaciones de preferencias de plantilla y mutaciones de perfil/memberships; pendiente de verificación de ejecución. Se valida `Origin` o, en su ausencia, `Referer` contra el origen externo calculado por Fastify tras aplicar la lista de proxies confiables. Las solicitudes Bearer explícitas conservan su contrato API.

### A04 — Respuestas de autenticación no cacheables
- **Estado:** implementado en login, logout, `GET /auth/session`, cambio de contraseña, Dashboard y rutas privadas de perfil, membership y preferencias de plantillas mediante `Cache-Control: no-store`; pendiente de verificación de ejecución.

### A05 — Un único transporte de sesión de navegador
- **Estado:** implementado para navegador. Login entrega cookie HttpOnly y no expone token en JSON por defecto. Los clientes API no-browser pueden solicitar explícitamente el token con `X-Bee-Session-Transport: bearer`; Bearer sigue aceptado en rutas API. La búsqueda estática del repositorio no encontró consumidores frontend/SDK que dependan del campo antiguo; integraciones externas deben adoptar el opt-in explícito.

### A06 — Endpoint de sesión actual
- **Estado:** implementado en código. `GET /auth/session` resuelve cookie/Bearer, valida sesión, cuenta, Tenant y membership, y devuelve solo el contexto mínimo; no devuelve el token. Pendiente de verificación de ejecución.

### A07 — Rate limiting real por cliente
- **Estado:** login implementado con almacenamiento Mongo compartido entre réplicas. Usa IP cliente resuelta por proxies confiables, hash SHA-256 de la IP (no almacena la IP en claro), ventana de 15 minutos, 10 intentos y contador saturado. Login y cambio de contraseña usan buckets separados. Los buckets tienen índice único y TTL. Falta ampliar políticas específicas a otros endpoints sensibles.

### A08 — Ciclo de credenciales
- **Estado:** parcialmente implementado. `POST /auth/password` exige sesión y contraseña actual, aplica mínimo de 12 caracteres, compara el cambio atómicamente y revoca todas las sesiones del principal. Falta recuperación segura del Owner y proceso de recuperación sin acceso a la sesión.

### A09 — Ciclo de sesión
- **Estado:** parcialmente implementado. Existen revocación por token/principal/Tenant, `POST /auth/logout-all`, expiración persistida con TTL, revocación tras cambio de contraseña y revocación inmediata de sesiones al suspender/revocar una membership. No se introduce refresh token; falta un flujo explícito de revocación administrativa de sesiones y evidencia de comportamiento distribuido.

### A10 — Contrato de autorización privado
- **Estado:** implementado estáticamente en rutas de autenticación, membership y preferencias de plantillas. Cookie HttpOnly y Bearer resuelven el mismo `ExecutionContext`; mutaciones por cookie exigen origen propio. Los IDs de Tenant no se aceptan como scope de autorización del cliente: el Tenant se obtiene de la sesión y de la autoridad local. Pendiente de verificación de ejecución.

### B01 — Roles canónicos
- **Estado:** parcialmente alineado. Lite ya admite `manager` en el API y replica las reglas de Cuore: Owner puede administrar roles no-Owner; Admin solo puede gestionar Manager/Member/Guest. `custom` permanece sin asignación porque no existe todavía un registro/policy engine de roles personalizados.

### B02 — Owner inmutable y único
- **Estado:** implementado estáticamente en el modelo actual. Índice único parcial por Tenant para el rol Owner, bootstrap idempotente que no promociona ni sustituye memberships existentes y rutas ordinarias que no permiten degradar, suspender ni revocar al Owner. La transferencia de Owner sigue fuera de alcance hasta definir un flujo explícito y auditable.

### C06 — Scope del browser runtime
- **Estado:** implementado estáticamente para Lite monoinquilino. El Dashboard inicializa `BeeLiteTemplateRuntime` con scope estable `lite`, sin exponer IDs internos de Tenant; el almacenamiento local de preferencias queda aislado por origen e instalación.

### Estado actualizado C01, C03, C04 y C07 — 17-12-2026
- **C01 — Parcial.** La portada del Dashboard ya ofrece accesos operativos al sitio público y a la configuración de plantillas; el shell mantiene navegación derivada del manifest y existe `/dashboard/settings` para activar/desactivar plantillas con autorización Owner/Admin. Se eliminó el enlace ficticio de Catálogo. La composición dinámica de módulos/páginas sigue pendiente del Module Runtime; no se ha simulado.
- **C03 — Parcial, primera implementación funcional.** El menú de las tres plantillas incluye acceso a «Sitio público». Las mutaciones del borrador, publicación y retirada exigen same-origin para cookie de navegador y autorización Owner/Admin; Lite dispone de una autoridad propia `LitePublicSiteAuthority`, separada del Public Site Registry de plataforma de Cuore. Mantiene un borrador por Tenant único, publicaciones inmutables numeradas, publicación/retirada y una pantalla `/dashboard/public` para editar título, descripción, locale y plantilla. El editor conserva la composición cargada y solo actualiza los nodos de título/descripción compatibles; al cambiar de plantilla genera una composición inicial válida. Usuarios autenticados sin permisos de gestión reciben modo de solo lectura. No incluye dominios personalizados: el sitio se sirve en `/public` y usa el host actual como canonical.
- **C04 — Parcial, SSR y caché implementados.** `/public` solo sirve la última publicación validada; renderiza SSR con la versión exacta del manifest y la composición persistida. Caché L1 acotada por proceso y L2 en Mongo con TTL de 60 segundos. Publicar/retirar invalida la caché compartida y la caché local del proceso que ejecuta la operación; otras instancias dejan de usar la versión anterior por la clave de publicación y el estado compartido. Falta instrumentar invalidación durable/eventos y verificar comportamiento multiinstancia.
- **C07 — Implementado en código, pendiente de verificación.** La composición se guarda en el borrador y se copia a una publicación versionada inmutable. Se valida contra el manifest tanto al guardar/publicar como al leer para SSR. El editor ya no sustituye silenciosamente composiciones personalizadas al guardar metadatos: conserva el árbol cargado y sincroniza los componentes estándar de título/descripción.
- **Límite deliberado:** no se han copiado dominios, DNS TXT, identidad de plataforma, Super Organization, MFA de plataforma ni rutas del Control Plane de Cuore. La identidad pública de Lite pertenece a su único Tenant.
- **Endurecimiento del bloque:** el editor detecta falta de permisos y bloquea los controles en modo solo lectura; las rutas públicas distinguen errores de autorización/validación de fallos de almacenamiento (estos últimos responden 503, no 403); la autoridad valida el actor de publicación y comprueba la asignación segura de versión.
- **Verificación:** cambios confirmados mediante lectura estática y SHA en GitHub. No se han ejecutado tests, builds, typechecks ni Actions.

### C05 — Locale en renderer
- **Estado:** implementado estáticamente y alineado con el contrato Cuore: `SurfaceRenderOptions` admite locale validado y renderiza el atributo HTML `lang`; Dashboard y Public propagan `es` como locale inicial Lite. La selección/configuración de locale por instalación queda pendiente de una autoridad de preferencias.

### C01 — Dashboard real
- **Estado:** parcial; no se declara cerrado. El shell ya usa la navegación del manifest y el selector de plantillas; se añadió `/dashboard/settings` como pantalla funcional para activar/desactivar plantillas mediante las autoridades existentes, respetando la autorización Owner/Admin de la API. Se retiró el enlace ficticio «Catálogo», que apuntaba a una sección inexistente.
- **Pendiente:** el Dashboard principal sigue sin composición de módulos/páginas autorizadas porque Lite todavía no dispone de Module Runtime funcional ni catálogo de módulos ejecutables. No se simula esa capacidad con tarjetas de demostración.

### C02 — Login integrado
- **Estado:** primera implementación completada estáticamente. Existe `GET /login` con formulario SSR accesible, envío same-origin a `/auth/login`, errores visibles, redirección de retorno limitada a rutas relativas, navegación automática desde Dashboard cuando falta sesión y acción de logout en el shell. No se ha verificado en navegador.

### Configuración de proxy para despliegues

`BEE_TRUSTED_PROXIES` acepta una lista separada por comas de IP o CIDR del proxy inmediato (por ejemplo `127.0.0.1,10.0.0.0/8`). Deben declararse las direcciones reales observadas por el proceso Lite; no copiar rangos de ejemplo sin verificar la topología. Si no se configura, no se confía en cabeceras reenviadas y una terminación TLS externa debe configurarse de forma coherente con la topología antes de habilitar cookies seguras.

## 4. Reglas de implementación

1. Cada hito se implementa en Lite de forma autónoma; se consulta Cuore V2 como referencia de contrato y comportamiento, no como dependencia de código.
2. No añadir una capa de abstracción si no elimina duplicación real o no hace cumplir un límite de seguridad.
3. No introducir Platform Identity, Super Organization, Control Plane, CustomerCompany ni Tenant adicional en Lite.
4. No inventar Location, transferencia de Location ni Owner por Location.
5. No copiar características exclusivas de plataforma a Lite.
6. No añadir workflows, GitHub Actions, tests, builds, typechecks, instalaciones ni despliegues sin autorización expresa.
7. Los cambios se hacen en unidades pequeñas, con lectura del SHA antes de actualizar y comprobación posterior del commit y contenido.
8. Un punto solo pasa a completado cuando el código satisface el criterio; la verificación de ejecución queda diferenciada de la inspección estática.

## 5. Referencias normativas

- Bee Cuore V2: `docs/01-architecture/lite-cuore-parity/README.md`, `docs/01-architecture/execution-context-and-universal-security-enforcement.md`, `docs/01-architecture/universal-module-data-query-and-mcp-integration-contract.md`.
- Lite: `docs/01-architecture/v2-architecture-alignment.md`, `docs/01-architecture/tenant-model.md`, `docs/01-architecture/identity-and-accounts.md`, `docs/01-architecture/phase-1-template-css-runtime-parity.md`.
- Seguridad de origen/proxy: [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).
- Seguridad de sesión/cookies: [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).


## Auditoría de alineación global — 21-12-2026

- Lite main inspeccionado en `031ae839f9f3f52675437a8192c76d0bb8289df3`; conserva su composition root, Core y Template Runtime propios.
- `src/module-runtime/contracts/module-manifest.contract.ts` contiene únicamente el contrato/validador declarativo. Su propio comentario aclara que no importa código, no concede permisos, no verifica firmas, no resuelve entitlements ni activa módulos. MOD-A1 sigue PARCIAL y no conectado al Module Registry.
- No se encontró un Bee MCP Runtime universal, Query Runtime universal ni Event/Job Runtime universal en el inventario inicial de `src/`. Se auditarán exhaustivamente al entrar en Fases 4, 5 y 7; no se presume inexistencia de consumers legacy por ausencia de un directorio con ese nombre.
- El parser ZIP corregido en Cuore no se copia a Lite. La instalación ZIP de templates en Lite continúa NO HECHA según el TODO Fase 1; la paridad se resolverá mediante implementación propia, no compartiendo código.
- No se ejecutaron builds, typechecks, tests, Actions, HTTP, navegador ni despliegues.


## Estado consolidado de las Fases 0–8 — 21-12-2026

| Fase | Bloque | Estado Lite | Situación |
|---|---|---|---|
| 0 | Infraestructura y Docker | **PARCIAL** | Inventario VPS, recursos, backups, restore y rollback pendientes. |
| 1 | Core, Bee UI y Template Runtime | **PARCIAL** | Scope CSS body y parser ZIP data-only + endpoint Owner/Admin implementados estáticamente; custom components, renderer, assets/locales y UI ZIP en Settings pendientes. |
| 2 | Bootstrap, identidad y tenancy | **PARCIAL** | Sesiones, recuperación de credenciales y propagación universal de contexto con gaps. Location bloqueada. |
| 3 | Seguridad y autorización | **PARCIAL** | Base existente; falta demostrar enforcement universal en todos los consumers. |
| 4 | Persistencia y Query Runtime | **NO HECHO** | Runtime universal y migración de consumers pendientes. |
| 5 | Event Delivery y Durable Jobs | **NO HECHO** | Outbox/Inbox, jobs durables, dedupe y recuperación pendientes. |
| 6 | Module Runtime universal | **PARCIAL** | Contrato MOD-A1 declarativo, no conectado al registry/lifecycle universal. |
| 7 | Bee MCP Runtime y AI Providers | **NO HECHO** | Runtime universal, inventario/migración de consumers, secretos/policy/cuotas pendientes. |
| 8 | Servicios transversales y módulos funcionales | **NO HECHO** | Inventario owner por owner, contratos y migración de módulos pendientes. |

Referencia de estados de Cuore y criterios de cierre: [TODO maestro global Fases 0–8](https://github.com/alexandre-aparicio/Bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-0-8-master-checklist.md). Gates dinámicos no ejecutados; no asumir funcionamiento validado.
