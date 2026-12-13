# Contratos de API y SDK — arquitectura de Bee Cuore Lite

## Estado y alcance

- **Rama:** `feat/api-and-sdk-contracts`.
- **Referencia auditada:** `alexandre-aparicio/bee-cuore`, rama `agente-dos`.
- **Estado:** auditoría inicial y propuesta de estructura; pendiente completar inventario y ratificar decisiones. No implementado ni verificado en Lite.
- **Objetivo:** definir un contrato HTTP coherente para el núcleo y una fachada estable para que los módulos consuman servicios del host sin acoplarse a internals, secretos o tecnología de almacenamiento.

Esta feature no vuelve a especificar:
- identidad, sesiones, MFA, Tenant, membership ni permisos de negocio;
- manifiestos, capacidades, permisos declarados, lifecycle ni eventos del runtime de módulos;
- transporte realtime, tickets SSE o distribución de eventos;
- contratos de almacenamiento Files, migraciones, backup u operación.

Esos documentos son autoridades de sus respectivos dominios. API/SDK los consume y define cómo se exponen a clientes y módulos.

## 1. Objetivos del contrato

1. Que las rutas del core y de los módulos sigan convenciones coherentes y documentadas.
2. Que la autorización se ejecute en backend con contexto derivado de sesión y Tenant; nunca confiar en IDs, roles o permisos enviados por el cliente.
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
- El contexto autenticado se adjunta a la request; los guards de rol y permisos evalúan ese contexto, no solo los claims del token.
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

Toda lista define límite por defecto, máximo, orden estable, campos filtrables y campos ordenables. El servidor aplica el tenant y los permisos antes de paginar; el cursor no puede ampliar el ámbito de autorización. No se aceptan filtros o nombres de campos arbitrarios que se traduzcan directamente a consultas de base de datos.

### 4.5 Idempotencia y concurrencia

Las operaciones de creación con reintentos de cliente, pagos/acciones externas o comandos no naturalmente idempotentes deberán declarar una política de idempotencia. La clave se limita a actor, ámbito y operación; el servidor conserva resultado/estado durante una retención definida y rechaza reutilización incompatible.

Las actualizaciones concurrentes que puedan pisarse deben utilizar versión/revision/ETag o una condición equivalente y responder con conflicto recuperable. No se exige añadir control optimista a recursos que no tengan ese riesgo.

### 4.6 Seguridad y límites

- Autorización en servidor en cada operación; no confiar en el frontend ni en roles enviados por el cliente.
- Contexto Tenant derivado de la sesión autenticada; IDs enviados por el cliente son selectores de recurso, nunca prueba de pertenencia.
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

El contrato de capacidades y sus permisos sigue en `module-runtime-contract.md`. Este documento define las reglas de diseño y consumo del SDK, no vuelve a enumerar ni reemplazar el catálogo de capacidades.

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

La auditoría inicial ha leído rutas de Auth, Time Tracking, Documents y Connected Devices, guards de autorización, servicios de host, tipos del plugin y runtime dinámico. Debe completarse el inventario de rutas de todos los plugins de primera parte y revisar tests asociados antes de cerrar las decisiones.

No se han ejecutado tests, builds, CI ni pruebas de carga. Esta especificación no implica que la API o el SDK estén implementados en Lite.
