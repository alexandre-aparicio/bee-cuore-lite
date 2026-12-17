# Contratos de API y SDK — arquitectura de Bee Cuore Lite

## Estado y alcance

- **Rama:** `main` (especificación consolidada).
- **Referencia histórica auditada:** `alexandre-aparicio/bee-cuore`, rama `agente-dos` (V1, solo lectura).
- **Autoridad compartida:** contratos de `alexandre-aparicio/bee-cuore:v2`.
- **Estado:** especificación documental; las decisiones pendientes siguen sujetas a ratificación. No implementado ni verificado en Lite.
- **Objetivo:** definir un contrato HTTP coherente para el núcleo y una fachada estable para que los módulos consuman servicios del host sin acoplarse a internals, secretos o tecnología de almacenamiento.

Esta feature no vuelve a especificar:
- identidad, sesiones, MFA, Tenant, membership ni permisos de negocio;
- manifiestos, capacidades, permisos declarados, lifecycle ni eventos del runtime de módulos;
- transporte realtime, tickets SSE o distribución de eventos;
- contratos de almacenamiento Files, migraciones, backup u operación.

Esos documentos son autoridades de sus respectivos dominios. API/SDK los consume y define cómo se exponen a clientes y módulos.

**Límite de edición:** las rutas de Platform Admin que aparecen en los inventarios siguientes son evidencia de la API V1 de Bee Cuore, no endpoints que Lite deba implementar. Lite no incluye Control Plane, Super Organization ni PlatformMembership. Sus APIs de Tenant operan únicamente dentro del Tenant único resuelto por el servidor.

## 1. Objetivos del contrato

1. Que las rutas del core y de los módulos sigan convenciones coherentes y documentadas.
2. Que la autorización se ejecute en backend con ExecutionContext tipado derivado de Session Authority y TenantMembership; nunca confiar en IDs, roles o permisos enviados por el cliente.
3. Que las entradas se validen con schemas explícitos y límites antes de ejecutar lógica de dominio.
4. Que respuestas, errores, paginación y compatibilidad tengan semántica predecible.
5. Que el SDK de módulos exponga capacidades versionadas del host, no objetos internos, secretos ni acceso arbitrario a la base de datos.
6. Que un módulo pueda evolucionar sin exigir cambios simultáneos de todos los consumidores.
7. Que la API sea compatible con instalación single-instance y despliegues con varias réplicas.

## 2. Superficies de API

| Superficie | Consumidor | Contrato |
|---|---|---|
| API de producto | Aplicación web y clientes oficiales | Recursos de Lite, autenticación, Tenant y operaciones de negocio |
| API de módulo | Frontend/cliente de un módulo | Rutas namespaced declaradas y autorización del módulo |
| API de dispositivo/integración | Aplicaciones externas autorizadas | Credenciales y capacidades específicas, sin reutilizar sesión de navegador |
| SDK/capacidades host | Código backend/frontend de módulos | Interfaces tipadas, versionadas y con mínimo privilegio |
| Integraciones salientes | Servicios externos | Webhooks/API de terceros con firma, timeout y política de reintentos propia |

No se expondrá una API interna de base de datos como API pública. Tampoco se permitirá que un módulo cree rutas fuera de sus prefijos declarados.

## 3. Auditoría inicial de Bee Cuore `agente-dos`

### 3.1 Servidor y registro de rutas

- Fastify es el servidor HTTP.
- Los plugins nativos se registran en scopes Fastify separados.
- Los paquetes dinámicos reciben un servidor Fastify encapsulado y declaran `apiPrefixes`; el runtime valida que sean rutas absolutas, no raíz, sin query/hash/traversal y sin solaparse con prefijos de otros módulos.
- El runtime de paquetes fija `bodyLimit` en 10 MiB para su servidor encapsulado.
- El runtime enruta las peticiones al servidor del módulo cuyo prefijo coincide. No se ha identificado en esta inspección un contrato común de OpenAPI o un prefijo de versión HTTP obligatorio para todas las rutas.

Evidencia:
- `src/index.ts`: `d634f698bd801886b61512dc670024b2fd55cbbf`.
- `src/core/plugin-manager.ts`: `202cc6fa97de58cf6396a79bd86d3b829869fcd6`.
- `src/core/dynamic-plugin-runtime.ts`: `4bc07d017985ce328e8b78220c908625ea893466`.
- `src/core/types.ts`: `013ae5344a91e81d2a67855e998ba2cacc4b2c24`.

### 3.2 Autenticación y autorización

- `requireAuth` verifica JWT y vuelve a resolver el contexto persistido de usuario, sesión, Tenant y membership.
- El contexto autenticado se adjunta a la request; los guards y authorities evalúan TenantUserContext o el contexto tipado correspondiente, no solo claims del token.
- Las rutas de módulos combinan autenticación, disponibilidad del módulo y permisos efectivos.
- Algunas rutas de integración/dispositivo usan credenciales separadas y capacidades propias.

Evidencia:
- `src/plugins/auth/auth.guard.ts`: `3f211a5eef7f4e4eacd6a654b3a475da93ef06bd`.
- `src/plugins/auth/auth.plugin.ts`: `6ca47df7d351b31461d522c183557e151a5df3ab`.
- `src/plugins/time-tracking/time-tracking.routes.ts`: `36780fece25e2b79358b193f354a80513d8f0cba`.
- `src/plugins/connected-devices/connected-devices.routes.ts`: `539a4f64778bad18d4f934d47a6ed6d64df5ae08`.

### 3.3 Validación y errores

En las rutas inspeccionadas se observan validaciones manuales, normalización de campos y respuestas de error con `{ error: string }` y códigos HTTP. Los casos de conflicto, estado no disponible, rate limit y falta de autorización utilizan códigos diferentes según la operación.

No se ha demostrado todavía:
- un schema de request/response obligatorio para todas las rutas;
- un envelope de error único;
- una taxonomía estable de códigos de error de máquina;
- una política uniforme de campos desconocidos, coerción y límites de payload;
- generación y publicación de OpenAPI desde las rutas.

Esto es una observación del conjunto de archivos leído, no una afirmación de que ningún otro paquete use schemas o documentación.

### 3.4 Paginación y límites

La ruta de listado de dispositivos limita resultados a 200, pero el inventario inicial no demuestra una convención global de paginación/cursor, ordenación o filtrado. La paginación deberá definirse antes de que los módulos creen contratos incompatibles.

### 3.5 Servicios del host y contexto de módulos

Bee Cuore expone servicios mediante un registro de servicios con scopes por plugin. Se identificaron contratos tipados para almacenamiento Files, acceso/permissions de Tenant, lifecycle de módulos, usuarios y dispositivos conectados. El runtime dinámico crea un scope de servicios para cada paquete y controla registro/reemplazo.

La referencia también permite que determinados plugins declaren `requiredServices`/ `optionalServices` basados en claves de configuración del host. El contrato Lite ya establece que esto no debe convertirse en API pública del ecosistema: las capacidades versionadas deben sustituir el acceso a secretos, configuración y servicios internos.

Evidencia:
- `src/core/plugin-services.ts`: `eed4921bc64ca009c9812720a6b3eaddefe92430`.
- `src/core/plugin-manager.ts`: `202cc6fa97de58cf6396a79bd86d3b829869fcd6`.
- `src/core/dynamic-plugin-runtime.ts`: `4bc07d017985ce328e8b78220c908625ea893466`.

## 4. Propuesta de contrato HTTP para Lite

### 4.1 Principios de rutas

- Mantener un prefijo reservado y estable para la API de producto, separado de rutas web y recursos estáticos.
- Versionar el contrato público mediante una versión mayor explícita en la URL o un mecanismo equivalente único; no mezclar versiones por endpoint sin política.
- Las rutas de módulos quedan namespaced bajo el ID del módulo y limitadas a los prefijos declarados en su manifiesto.
- Usar sustantivos para recursos y métodos HTTP según semántica; acciones de dominio solo cuando no sean CRUD natural.
- No exponer IDs internos de almacenamiento o claves de base de datos como contrato estable.
- Las rutas públicas, autenticadas de usuario, de dispositivo y de servicio deben tener esquemas de autenticación distintos y explícitos.

El prefijo exacto, estrategia de versionado y reglas de compatibilidad son decisiones pendientes de ratificación.

### 4.2 Request y response

Cada operación pública deberá declarar:
- método y path;
- autenticación requerida y audiencia;
- permisos/capacidades requeridas;
- schema de params, query y body;
- límites de tamaño y cardinalidad;
- códigos de respuesta y schema de éxito;
- errores de negocio esperados;
- efectos secundarios, idempotencia y auditoría;
- política de paginación si devuelve colecciones.

Los schemas serán la fuente de verdad para tipos, validación y documentación. Evitar mantener manualmente tipos TypeScript y OpenAPI divergentes.

### 4.3 Errores

Propuesta de envelope estable:
- `code`: código de máquina namespaced e inmutable;
- `message`: texto seguro y legible, no destinado a lógica del cliente;
- `requestId`: identificador de correlación;
- `details`: datos estructurados opcionales y no sensibles, validados por tipo de error.

El status HTTP seguirá expresando la clase general del resultado. No devolver stack traces, consultas, rutas internas, secretos ni mensajes de proveedor. El envelope definitivo debe coordinarse con errores de autenticación y de módulos sin duplicar sus políticas.

### 4.4 Paginación y filtros

Se recomienda paginación por cursor para colecciones que puedan crecer o cambiar durante el recorrido. Offset/page puede reservarse a catálogos pequeños y estables cuando sea suficiente.

Toda lista define límite por defecto, máximo, orden estable, campos filtrables y campos ordenables. El servidor aplica el Tenant scope derivado de contexto y los permisos antes de paginar; location scope se valida dentro del Tenant cuando aplique. El cursor no puede ampliar el ámbito de autorización. No se aceptan filtros o nombres de campos arbitrarios que se traduzcan directamente a consultas de base de datos.

### 4.5 Idempotencia y concurrencia

Las operaciones de creación con reintentos de cliente, pagos/acciones externas o comandos no naturalmente idempotentes deberán declarar una política de idempotencia. La clave se limita a actor, ámbito y operación; el servidor conserva resultado/estado durante una retención definida y rechaza reutilización incompatible.

Las actualizaciones concurrentes que puedan pisarse deben utilizar versión/revision/ETag o una condición equivalente y responder con conflicto recuperable. No se exige añadir control optimista a recursos que no tengan ese riesgo.

### 4.6 Seguridad y límites

- Autorización en servidor en cada operación; no confiar en el frontend ni en roles enviados por el cliente.
- TenantUserContext derivado por Session Authority y Membership Authority; los IDs enviados por el cliente son selectores de recurso, nunca prueba de pertenencia. locationId es un scope adicional validado dentro del Tenant.
- Validación de entrada, límites de body, arrays, strings, uploads y filtros.
- Rate limits por identidad, tenant, IP y operación según riesgo.
- CORS explícito, protección CSRF donde aplique cookie auth, política de origen y cabeceras seguras.
- Secretos y credenciales fuera de URL, logs, errores y SDK frontend.
- Redacción de datos sensibles en logs y telemetría.
- Autorización separada para credenciales de dispositivos, integraciones y usuarios.

Los límites numéricos y mecanismos se fijarán con el perfil operativo y pruebas, no copiando valores aislados de Bee Cuore.

## 5. Propuesta de SDK de módulos

### 5.1 Regla central

El SDK es una fachada tipada sobre capacidades del host. No es un wrapper que entregue `BeeContext`, Fastify, MongoDB, filesystem, variables de entorno ni tokens globales.

El contrato de capacidades y sus permisos sigue en `module-runtime-contract.md`. Query Runtime y Bee MCP Runtime se rigen además por el contrato universal adoptado en `../../01-architecture/universal-query-and-mcp-runtime-contract.md` y por su autoridad normativa V2. Este documento define API/SDK, no crea mecanismos alternativos.

### 5.2 Separación backend/frontend

- **Backend SDK:** capacidades del host invocables desde handlers/servicios del módulo, con contexto de actor y Tenant derivado del servidor y revalidación de permisos.
- **Frontend SDK:** cliente de API del host para recursos autorizados y navegación; no recibe JWT/refresh token bruto por defecto.
- Los métodos del SDK son asíncronos cuando dependen de red/almacenamiento y devuelven tipos de dominio, no documentos crudos de base de datos.
- Las capacidades incompatibles cambian de versión mayor; las adiciones compatibles mantienen la versión.
- El host valida capacidades declaradas y concedidas al instalar/montar el módulo y vuelve a comprobar autorización al ejecutar operaciones sensibles.

### 5.3 Contratos de servicio

Cada servicio versionado debe declarar:
- ID de capacidad y versión;
- interfaz pública y tipos de entrada/salida;
- contexto requerido (actor, tenant, módulo);
- permiso necesario y regla de aislamiento;
- errores tipados;
- límites, timeout y comportamiento de reintento;
- garantía de idempotencia/consistencia;
- compatibilidad y política de deprecación.

No se expone el registro mutable de servicios como API de módulos. El runtime resuelve los adaptadores permitidos a partir del manifiesto y del catálogo del host.

### 5.4 Compatibilidad y evolución

- La versión de API/capacidad es independiente de la versión del módulo y del runtime.
- El host publica las versiones soportadas y el módulo declara rangos compatibles.
- Retirar una capacidad requiere deprecación anunciada, ventana de transición y herramienta de diagnóstico de módulos afectados.
- El SDK no puede depender de rutas internas no versionadas del core.
- No se permite que el módulo sustituya ni monkey-patchee clientes compartidos del host.

## 6. Decisiones pendientes

1. Prefijo canónico y estrategia de versionado HTTP.
2. Envelope definitivo de errores y catálogo de códigos.
3. Fuente de schemas (JSON Schema/OpenAPI/TypeBox u otra) y generación de tipos.
4. Convención de paginación por cursor y formato del cursor opaco.
5. Política de idempotency keys, retención y conflictos.
6. SDK frontend: transporte, manejo de sesión y estrategia de renovación sin exponer tokens.
7. SDK backend: mecanismo de inyección y contexto autorizado.
8. Compatibilidad/deprecación de APIs y capacidades.
9. Exposición de APIs externas para dispositivos e integraciones y su autenticación.
10. Límites numéricos, rate limits y timeouts por operación.

No se fijan librerías ni proveedores antes de contrastar el baseline técnico real de Lite y sus dependencias.

## 7. Evidencia y límites de auditoría

La auditoría documentada cubre las superficies y familias enumeradas en este documento, con lectura de rutas, guards, servicios host, runtime y una muestra representativa de suites. El inventario se mantiene deliberadamente como representativo, no exhaustivo: no se afirma haber inspeccionado todas las rutas, handlers, schemas ni clientes frontend de Bee Cuore. Esa cobertura deberá completarse sobre el código real de Lite antes de implementar o declarar compatibilidad.

No se han ejecutado tests, builds, CI ni pruebas de carga. Esta especificación no implica que la API o el SDK estén implementados en Lite.

### 3.6 Inventario inicial de rutas de plugins

La lectura de los puntos de registro de rutas muestra varias familias HTTP. No es todavía un inventario exhaustivo de los 78 archivos TypeScript bajo `src/plugins`; identifica superficies representativas y convenciones reales:

| Área | Ejemplos de rutas observadas | Observación |
|---|---|---|
| Access | `/access/permissions`, `/access/roles`, `/access/policies` | Recursos de autorización y políticas. |
| Accounts / Identity | `/accounts/me`, `/accounts/me/profile`, `/identity/parties` | Contexto de cuenta actual y recursos de identidad. |
| Organizations | `/companies`, `/companies/:companyId/memberships`, `/companies/:companyId/audit-events` | Mezcla de CRUD y acciones explícitas de dominio. |
| Teams | `/companies/:companyId/teams`, `/resource-access/...` | Rutas anidadas por organización. |
| Files | `/files`, `/files/:fileId` | Metadatos/operaciones de archivo; contenido tiene límites específicos. |
| Documents | `/documents`, `/documents/folders`, `/public/documents/:publicId` | Rutas centralizadas en un registro separado de handlers. |
| Time Tracking | `/time-tracking/me/status`, `/clock-in`, `/team/corrections` | Rutas y handlers separados; comandos de transición con operationId. |
| Connected Devices | `/connected-devices/pairing-challenges`, `/:deviceId/approve`, `/:deviceId/revoke` | Rutas de dashboard y de dispositivo con autenticaciones distintas. |
| Notifications / Messages | `/notifications`, `/notifications/realtime-ticket`, `/messages/conversations` | Listas y operaciones realtime; límites específicos por ruta. |
| Marketplace | `/marketplace/plugins`, `/install-jobs/:jobId` | Operaciones de lifecycle y consulta de jobs. |
| Mail | `/mail/accounts`, `/mail/messages`, `/mail/send` | Validación manual de campos y paginación offset. |
| Bulk Operations | `/bulk-operations/jobs`, `/confirm`, `/retry-failed` | Operaciones largas y comandos explícitos. |
| Platform Admin (evidencia V1, no disponible en Lite) | `/platform/companies`, `/platform/plugin-packages` | Superficie de Control Plane de Bee Cuore; excluida del perfil Lite. |

Evidencia adicional de rutas:
- `src/plugins/bee-access/bee-access.plugin.ts`: `815af651ff4525dfa36d6be8a5db893f30d18de6`.
- `src/plugins/bee-accounts/bee-accounts.plugin.ts`: `e8dd7310f2f36adf6c79a9a63c199d684c7630c3`.
- `src/plugins/bee-identity/bee-identity.plugin.ts`: `51ce0b32d532a2c6faedba3db88e80ada90e71af`.
- `src/plugins/bee-organizations/bee-organizations.plugin.ts`: `772b351bd05eb70c006ba6e14bd50779231fdb9c`.
- `src/plugins/bee-personal-area/bee-personal-area.plugin.ts`: `7012f89d2da2ba43b3013dbd6d75daf3a7c941d4`.
- `src/plugins/bee-relationships/bee-relationships.plugin.ts`: `fee73779e25f247fccc2b6571cc301621a690ea0`.
- `src/plugins/bulk-operations/bulk-operations.plugin.ts`: `e68781ddd36ea2ad438d506e1843a4ee41a73f4c`.
- `src/plugins/files/files.plugin.ts`: `7394ef1c987535f2da6f522751704ddbfec95b5d`.
- `src/plugins/google-maps/google-maps.plugin.ts`: `85ba59abb8c017d84df973475a17091d8749451d`.
- `src/plugins/localization/localization.plugin.ts`: `c92e04e4ecb2c0bc2b6deb7a82e7577f7a7fa50f`.
- `src/plugins/mail/mail.plugin.ts`: `b1568c5b0baaddf92dd2b5cb271c1bd861a5d49a`.
- `src/plugins/marketplace/marketplace.plugin.ts`: `af9cccead28e79817c0dd216970706a077cc8b3e`.
- `src/plugins/messages/messages.plugin.ts`: `0bbdf25610ec700cf440876bad4710a084037d0e`.
- `src/plugins/notifications/notifications.plugin.ts`: `197430eb3f1a0ae5af54bd4c37d74321cf696357`.
- `src/plugins/organizations/organizations.plugin.ts`: `1e21d130d95b364c6d61f66cfbfd0dd718ec11d2`.
- `src/plugins/platform-admin/platform-admin.plugin.ts`: `ebf2413b71a1d8b56e720f7ef9c7a65c2c236b1d`.
- `src/plugins/teams/teams.plugin.ts`: `48a1a0a9487d0d6f56d66f895ef3eefb2c9db510`.
- `src/plugins/time-tracking-connected/time-tracking-connected.plugin.ts`: `f59feb0dd2afbb19a0dd56030ae71fdeabc2b476`.

### 3.7 Convenciones observadas y divergencias

- Los genéricos TypeScript de Fastify tipan `Params`, `Body` y `Querystring`, pero por sí solos no validan los datos en runtime. En los handlers revisados hay normalización/validación manual; Documents separa algunas reglas puras en `documents.validators.ts`.
- La forma de error no es uniforme: predominan `{ error: string }`, pero Time Tracking también devuelve `errorCode`. Los status 400, 401, 403, 404, 409, 410, 429, 502 y 503 se usan según el caso.
- Hay al menos tres patrones de paginación: `limit/skip` en Mail, `limit/before` en Messages y `page/limit` en auditoría de Organizations. Otros endpoints aplican límites fijos, como 200 dispositivos, o límites por defecto/máximo por handler.
- Time Tracking utiliza `operationId` para reconocer reintentos de una transición y devolver el resultado ya creado. Es una implementación local de idempotencia, no un contrato común de API.
- Documents separa rutas, controller, handlers, validators, service y repository. Otros plugins concentran más lógica de ruta en un único archivo. Esto es una diferencia de organización interna, no una razón para imponer una arquitectura de carpetas a cada módulo.
- Los prefijos `apiPrefixes` del manifiesto resuelven aislamiento y enrutamiento del runtime; no sustituyen versionado del contrato HTTP.

Evidencia:
- `src/plugins/documents/documents.routes.ts`: `53b9a8b94eb2c5684125a1f103dc3f3a78b0965e`.
- `src/plugins/documents/documents.controller.ts`: `2cc79a5390bca359cec15603157f458e0645d061`.
- `src/plugins/documents/documents.validators.ts`: `29e9ef8ffab458614694962f5ca0afad653b625f`.
- `src/plugins/time-tracking/time-tracking.handlers.ts`: `b8062b74d7fedc55fb631a96cf382463706f8e4b`.
- `src/plugins/mail/mail.plugin.ts`: `b1568c5b0baaddf92dd2b5cb271c1bd861a5d49a`.

### 3.8 Servicios host y límites del SDK

El contrato del runtime Lite ya declara capacidades versionadas y permisos. La auditoría de Bee Cuore muestra servicios host tipados pero también una superficie heredada de configuración requerida/opcional. El SDK de Lite debe resolver capacidades desde el runtime compartido y entregar interfaces acotadas; no debe exponer `BeeContext`, `FastifyInstance`, MongoDB, `process.env`, claves de firma o credenciales de proveedores. Los accesos a datos usan Query Runtime y las tools MCP usan Bee MCP Runtime.

La API frontend y backend son dos clientes distintos:
- el backend recibe adaptadores de capacidades en contexto del módulo y un actor/tenant autorizado por el host;
- el frontend recibe un cliente limitado que llama a endpoints del host y nunca obtiene bearer/refresh tokens globales por defecto;
- las APIs externas de dispositivo usan credenciales específicas y no se reutiliza el token de sesión de dashboard.

No se añadirá un catálogo de capacidades aquí: su fuente de verdad es `module-runtime-contract.md`.

### 3.9 Cobertura de pruebas de API revisada (no ejecutadas)

Se localizaron suites que cubren comportamientos HTTP relevantes:

- `test/files.integration.test.ts`: aislamiento por Tenant, tokens de cliente público, autorización de escritura, referencias ligadas a sesión, MIME/contenido y cuotas.
- `test/time-tracking.integration.test.ts`: transiciones de estado, idempotencia mediante `operationId`, conflictos, validación de horarios y aislamiento por Tenant.
- `test/notifications.integration.test.ts`: autenticación, aislamiento, lectura y emisión de ticket; no cubre entrega WebSocket (se detalla en la feature realtime).
- `test/mail.integration.test.ts`: privacidad de credenciales, aislamiento por Tenant, roles, TLS, unicidad y errores de configuración.
- `test/marketplace.integration.test.ts`: visibilidad y acciones según grants/entitlements, activación e instalación de paquetes y operaciones de lifecycle.
- `test/connected-devices.test.ts`: permisos de conectores, validación de pairing y restricciones de administración.

Estas pruebas demuestran que existen controles por área, pero no un contrato uniforme de respuesta, error, paginación o schema. Varias suites están condicionadas a disponer de MongoDB mediante `skip: !uri`; la existencia del test no implica que se haya ejecutado en esta auditoría.

Evidencia:
- `test/files.integration.test.ts`: `6479c12395dda1dbf6c42ffc633c14b9ac822b10`.
- `test/time-tracking.integration.test.ts`: `405b573e99e730c3a7be1179a5a95a44c10962f0`.
- `test/notifications.integration.test.ts`: `55d3aa24f4dc9cd47c3aaf29d217c9bf98ac9a2d`.
- `test/mail.integration.test.ts`: `665bbb4d87ab7ff196fcff09370f7e65c398ccb6`.
- `test/marketplace.integration.test.ts`: `a4eeac4fcedbbcce9eca2ea3cda4e6711c0f00ba`.
- `test/connected-devices.test.ts`: `8d02868765db932244e8f9b7fb86a811847beb87`.

### 3.10 Baseline tecnológico y clientes HTTP

- Bee Cuore declara Fastify 5 como servidor HTTP y no declara TypeBox, Zod ni un generador OpenAPI como dependencia directa en `package.json`. Fastify incluye validación/serialización basada en JSON Schema/Ajv, pero el inventario leído no muestra schemas declarados sistemáticamente en las rutas revisadas.
- El runtime de paquetes fija un límite de body de 10 MiB en su servidor encapsulado; el host configura también un límite HTTP global de 10 MiB. Esto no sustituye límites específicos de upload, arrays, strings ni operaciones.
- El cliente Angular de Documents usa `fetch` directamente, compone `/api` y rutas locales, añade Bearer token manualmente y convierte los errores a `Error(message)`. No se ha identificado en esta inspección un cliente HTTP común de plataforma que unifique autenticación, correlación, errores y reintentos.
- El servicio frontend recibe el token como argumento en cada método. Esto es un detalle de la integración actual de Documents, no un patrón que deba convertirse en contrato del SDK de módulos.
- La API de dispositivos es distinta de la API de usuario: utiliza credenciales/tokens de dispositivo, refresh con `requestId` estable y controles de reutilización. No debe mezclarse con el cliente de sesión del navegador.

Evidencia:
- `package.json`: `8e344c7819d66043b9eb9568dce1e9347d3c4520`.
- `src/index.ts`: `d634f698bd801886b61512dc670024b2fd55cbbf`.
- `src/core/dynamic-plugin-runtime.ts`: `4bc07d017985ce328e8b78220c908625ea893466`.
- `apps/web/src/app/documents/documents-api.service.ts`: `69820e3e261b33c38faf8f5afc9597340efb37c5`.

## 4.7 Propuesta de decisiones técnicas para Lite

Estas son recomendaciones para ratificación, no decisiones implementadas:

1. **Schemas:** utilizar JSON Schema como contrato canónico de entrada/salida por su integración nativa con Fastify y su interoperabilidad con OpenAPI. Centralizar schemas por recurso/operación; derivar tipos TypeScript desde esa fuente o validarlos en CI para evitar divergencias. Añadir una librería solo si el baseline de Lite demuestra una necesidad concreta.
2. **Validación:** validar params, query, body y respuestas en el borde HTTP. Rechazar tipos/formas inválidas; definir explícitamente coerción, campos adicionales y límites. No confiar en genéricos TypeScript como validación runtime.
3. **Errores:** envelope estable con `code`, `message`, `requestId` y `details` opcional. El código es estable y apto para lógica; el mensaje puede traducirse/cambiar. Mapear errores de validación, autenticación, autorización, ausencia, conflicto, rate limit y fallo interno a status HTTP coherentes.
4. **Paginación:** cursor opaco para colecciones que crecen y pueden cambiar; offset/page solo para listados acotados donde el salto de página sea requisito real. Siempre orden total estable, máximo de página y filtro de Tenant/permisos antes de aplicar cursor.
5. **Idempotencia:** adoptar un header estándar `Idempotency-Key` para comandos mutadores con riesgo real de reintento/doble efecto. Mantener `operationId` en integraciones existentes hasta migración; no exigir claves en cada PATCH/POST sin justificación.
6. **Concurrencia:** ETag/If-Match o revisión explícita para recursos editables con riesgo de sobrescritura; conflicto tipado cuando la versión ya no coincide.
7. **Versionado:** reservar una versión mayor para contratos públicos y compatibilidad aditiva dentro de la misma versión. La ruta canónica exacta debe decidirse con el proxy y el baseline de Lite; no asumir que `apiPrefixes` del manifiesto resuelve versionado.
8. **SDK:** separar cliente frontend de API y SDK backend de capacidades. El cliente frontend no recibe ni expone refresh tokens; la sesión se gestiona en el host. El SDK backend solo recibe capabilities autorizadas y contexto de ejecución acotado. No exponer el registro genérico `services.get(key)` a módulos como API pública.

## 4.8 Contrato mínimo de respuesta

Propuesta conceptual (los campos exactos quedan sujetos a ratificación):

- Éxito de recurso: objeto de recurso o envelope de recurso uniforme; elegir uno y mantenerlo en todas las rutas de una versión.
- Colección paginada: `items`, `pageInfo` con `nextCursor`/indicador de continuación y metadatos estrictamente necesarios.
- Error: `error.code`, `error.message`, `error.requestId` y `error.details` opcional.

No mezclar `{error:string}`, `{errorCode:string}` y respuestas ad hoc dentro de la misma API versionada. Los endpoints binarios/streaming definen explícitamente su content type, headers y errores previos al inicio del stream.


## 8. Cierre documental y condiciones para implementación

La arquitectura queda cerrada como baseline documental: define las superficies de API, los límites entre API de producto, API de módulos e integraciones, los principios de validación y seguridad, y la separación entre cliente frontend y SDK backend basado en capacidades del host.

Este cierre no convierte en decisiones aprobadas los puntos del apartado 6. El prefijo/versionado, el envelope de errores, la fuente de schemas, la paginación, la idempotencia, el transporte del SDK y sus mecanismos de inyección permanecen como decisiones explícitamente abiertas. Deberán ratificarse conjuntamente antes de fijar contratos públicos o implementar clientes.

Antes de implementar será necesario:
- contrastar esta arquitectura con el árbol y las dependencias reales de Lite;
- completar el inventario de rutas, schemas y clientes que efectivamente entren en el primer alcance;
- comprobar la compatibilidad con los contratos canónicos de identidad, Tenant, runtime de módulos, Files y comunicaciones;
- convertir las decisiones ratificadas en schemas/fixtures y criterios verificables.

La fase de implementación y verificación requiere autorización expresa. Hasta entonces, el estado es **especificación documental cerrada; implementación pendiente**.

## Referencias opacas e identificadores públicos

Las APIs y SDK de Lite deben consumir el OpaqueReferenceCodec compartido. Los IDs internos de persistencia no se publican directamente cuando el contrato del recurso exige una referencia opaca.

- Las referencias están tipadas por recurso y purpose/audience; su integridad, versión y expiración las valida el codec común.
- La referencia puede estar ligada a sesión y contexto Tenant según la política del recurso.
- Resolver/desenmascarar una referencia no autoriza la operación.
- El servicio owner vuelve a comprobar TenantMembership, permisos, ACL, estado y entitlement.
- Los módulos no implementan codificadores propios ni aceptan tenantId/locationId como prueba de pertenencia.
- Los DTOs, errores, eventos y resultados MCP deben respetar la misma política de exposición.

## Alineación normativa V2 y perfil Lite

Esta especificación define la fachada HTTP y el SDK; no redefine las autoridades de identidad, contexto, autorización, consultas o MCP.

- [Identidad y cuentas Lite](../../01-architecture/identity-and-accounts.md): Global Account, Bee Authentication, Session Authority y TenantMembership.
- [Contrato universal Query + MCP Lite](../../01-architecture/universal-query-and-mcp-runtime-contract.md).
- [V2 — Execution Context y seguridad universal](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/execution-context-and-universal-security-enforcement.md).
- [V2 — contrato universal Query + MCP](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/universal-module-data-query-and-mcp-integration-contract.md).
- [V2 — Bee Authentication & Session Authority](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/02-modules/bee-authentication-session-authority-acceptance.md).

Reglas obligatorias:
1. Una instalación Lite opera un Tenant; admite varias localizaciones bajo ese Tenant.
2. El backend resuelve el contexto; no se acepta un tenantId como autoridad del cliente.
3. Los módulos consumen capacidades versionadas del host y no reciben acceso raw a persistencia, credenciales o contexto interno.
4. CRUD, listados, filtros, agregaciones, exports y jobs usan Query Runtime.
5. Publicación/consumo MCP pasa por Bee MCP Runtime.
6. La sesión se administra por Session Authority; el frontend SDK no recibe refresh credentials.
7. Los endpoints de plataforma/control plane no forman parte del perfil Lite.
8. La instalación, activación, entitlement y autorización se verifican por separado.

**Estado:** adopción documental de los contratos compartidos; no acredita implementación ni validación en Lite.


## Autenticación de Lite — transporte de sesión vigente (2026-12-17)

El runtime Lite es independiente y aplica dos transportes explícitos sobre la misma Session Authority:

- **Navegador:** `POST /auth/login` emite cookie `bee_lite_session` HttpOnly, host-only, SameSite=Lax y Secure cuando la conexión HTTPS está validada. El JSON no expone el token por defecto. Las solicitudes privadas de navegador usan `credentials: "same-origin"`; las mutaciones con cookie validan Origin/Referer.
- **Cliente API no-browser:** solicita expresamente el token de respuesta con `X-Bee-Session-Transport: bearer`. El cliente lo envía después como `Authorization: Bearer <token>`. El token sigue siendo opaco, persistido solo como hash y limitado a la instalación/Tenant.
- **Estado de sesión:** `GET /auth/session` devuelve estado y contexto mínimo, nunca el token.
- **Cierre:** `POST /auth/logout` revoca la sesión actual; `POST /auth/logout-all` revoca todas las sesiones del principal.
- **Cambio de contraseña:** `POST /auth/password` exige sesión y contraseña actual, aplica rate limiting y revoca todas las sesiones después del cambio.

No existe refresh token en Lite actualmente. No introducirlo sin almacenamiento y rotación atómicos, detección de replay y pruebas de revocación. Las integraciones externas que dependían del antiguo `accessToken` automático deben solicitar el modo Bearer explícito.
