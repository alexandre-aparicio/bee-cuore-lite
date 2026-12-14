# Comunicaciones y tiempo real — arquitectura de Bee Cuore Lite

## Estado y alcance

- **Rama:** `main` (especificación consolidada).
- **Referencia histórica auditada:** `alexandre-aparicio/bee-cuore`, rama `agente-dos` (V1, solo lectura).
- **Autoridad compartida:** contratos de `alexandre-aparicio/bee-cuore:v2`.
- **Estado en Lite:** especificación documental; no implementado ni verificado.
- **Objetivo:** definir cómo se comunican frontend, backend, módulos y procesos de fondo, y cómo se distribuyen eventos y actualizaciones en tiempo real en una instalación pequeña y en despliegues con varias instancias.

Esta especificación es complementaria, no sustitutiva:
- El contrato universal de módulos ya define `events.publish.v1` y `events.subscribe.v1`, permisos, namespaces y esquemas de payload.
- La arquitectura de instalación y operación ya define sesiones persistidas, estado compartido, workers, leases, caché y el requisito de distribución entre instancias.
- Identidad y cuentas sigue siendo la autoridad de sesiones y autenticación.

Este documento concreta el plano de comunicaciones y entrega de eventos. No vuelve a definir identidad, permisos de negocio, lifecycle de módulos ni jobs durables.

## 1. Principios

1. **La API HTTP es el contrato funcional principal.** El tiempo real comunica que algo ha cambiado; no sustituye las operaciones de consulta ni las reglas de negocio.
2. **La persistencia es la fuente de verdad.** Un mensaje, notificación, cambio de estado o trabajo importante debe poder recuperarse mediante una consulta autorizada aunque se pierda una conexión push.
3. **Separar evento de transporte.** Los módulos publican eventos declarados mediante el host; no administran directamente sockets, conexiones de usuario ni infraestructura de mensajería.
4. **Autorización en servidor.** Ocultar un evento en la interfaz no concede ni revoca permisos. El backend valida Global Account, Session Authority, TenantMembership/contexto Tenant y permisos tanto al aceptar una suscripción como al entregar información protegida; location scope se comprueba dentro del Tenant cuando aplique.
5. **Local-first, multi-instance-ready.** Una instalación de una instancia puede usar un adaptador local, pero el contrato no debe depender de memoria local ni requerir cambios de dominio al distribuirse entre réplicas.
6. **Entrega recuperable, no promesa de exactly-once.** Las conexiones pueden interrumpirse y los eventos pueden repetirse o perderse en tránsito. Se requieren identificadores, deduplicación y recuperación desde datos persistidos.
7. **No elegir ahora un broker.** Redis, un broker dedicado, un servicio cloud o un mecanismo basado en la base de datos son decisiones de infraestructura posteriores a medir carga y requisitos. El dominio depende de interfaces, no del proveedor.

## 2. Modelo de comunicación

| Canal | Uso | Autoridad |
|---|---|---|
| HTTP/HTTPS request-response | Consultas, comandos, CRUD, autenticación, estado y operaciones de módulos | Contrato funcional y autorización |
| Eventos internos | Comunicación desacoplada entre capacidades backend | Contrato de eventos versionado |
| Push server-to-client | Avisos y cambios que deben reflejarse sin polling continuo | Señal de actualización; no fuente de verdad |
| Jobs durables | Operaciones largas o reintentables | Contrato de jobs del runtime y del core |
| Integraciones externas | Webhooks y APIs de terceros, cuando se definan | Contrato específico, firma y política de reintentos |

No se utilizará una conexión persistente para mantener viva una operación de negocio larga. La petición HTTP acepta la operación y devuelve su identificador; el job durable ejecuta el trabajo y la interfaz consulta o recibe cambios de estado.

## 3. Auditoría de Bee Cuore `agente-dos`

La auditoría distingue comportamiento observado en código de propuestas para Lite. Los SHA siguientes identifican los blobs inspeccionados.

### 3.1 HTTP y registro de plugins

- Fastify es el servidor HTTP y `@fastify/websocket` se registra en el host.
- El plugin manager monta cada plugin en un scope Fastify independiente y le proporciona un event bus con namespace propio.
- Los plugins exponen rutas HTTP en su scope. Las rutas privadas verifican JWT y vuelven a resolver el contexto persistido de usuario/sesión/membership.
- Los paquetes frontend reciben contexto del host y navegan mediante el registro frontend. El registro inspeccionado contiene un contexto tipado con `accessToken`; el contrato Lite de módulos ya propone no propagar tokens por defecto.

Evidencia:
- `src/index.ts`: `d634f698bd801886b61512dc670024b2fd55cbbf`.
- `src/core/plugin-manager.ts`: `202cc6fa97de58cf6396a79bd86d3b829869fcd6`.
- `src/core/types.ts`: `013ae5344a91e81d2a67855e998ba2cacc4b2c24`.
- `src/plugins/auth/auth.guard.ts`: `3f211a5eef7f4e4eacd6a654b3a475da93ef06bd`.
- `apps/web/src/app/plugins/plugin-frontend-registry.service.ts`: `349a1be8e17b56a812f2df25f46916a51541b64e`.

### 3.2 Event bus interno

`BeeEventBus` mantiene listeners en un `Map` local al proceso. Los eventos no incluidos en `sharedEvents` se prefijan con el nombre del plugin. `forPlugin()` comparte el mapa de listeners del proceso, pero no crea distribución entre procesos o servidores.

En el arranque de la referencia, `src/index.ts` construye explícitamente el bus con:
- `bee.started`
- `auth.login`
- `notification.request`
- `membership.status.changed`

El valor por defecto del constructor también incluye `messages.realtime`, pero esa lista por defecto no se utiliza cuando el arranque pasa su propia lista explícita.

**Incidencia estática detectada:** `messages.plugin.ts` emite `messages.realtime`; `notifications.plugin.ts` escucha `messages.realtime`. Como el evento no está en la lista explícita de eventos compartidos, el plugin manager les asigna namespaces distintos (`messages:messages.realtime` y `notifications:messages.realtime`). La entrega entre esos dos listeners no coincide con el código inspeccionado. El cableado estáticamente no puede emparejar ambos listeners con la configuración de arranque inspeccionada. Se registra como defecto estático confirmado en el código leído; el impacto observable y su corrección requieren una prueba de integración. No se modifica la referencia durante esta documentación.

Evidencia:
- `src/core/event-bus.ts`: `ea647a56a17f1dbe1762854396adc7067584dd6e`.
- `src/index.ts`: `d634f698bd801886b61512dc670024b2fd55cbbf`.
- `src/core/plugin-manager.ts`: `202cc6fa97de58cf6396a79bd86d3b829869fcd6`.
- `src/plugins/messages/messages.plugin.ts`: `0bbdf25610ec700cf440876bad4710a084037d0e`.
- `src/plugins/notifications/notifications.plugin.ts`: `197430eb3f1a0ae5af54bd4c37d74321cf696357`.

### 3.3 WebSocket de notificaciones y mensajes

El plugin Notifications:
- emite un ticket mediante `POST /notifications/realtime-ticket`, tras autenticar la sesión de dashboard;
- almacena tickets en un `BoundedTicketStore` en memoria, de un solo uso, con TTL de 30 segundos y capacidad máxima de 5.000;
- vincula el ticket a usuario, tenant, sesión e IP;
- consume el ticket en `GET /realtime` con upgrade WebSocket;
- al abrir la conexión vuelve a consultar sesión persistida, usuario activo, membership activa y estado de la organización;
- mantiene los sockets conectados en un `Set` local del proceso;
- entrega `notification:new` y `message:new` a sockets conectados a ese mismo proceso.

Las notificaciones se guardan en MongoDB antes de enviarse al socket. Los mensajes también se guardan antes de emitir su evento interno. La persistencia permite consultar el estado por HTTP, pero el socket no ofrece replay/cursor de eventos en el código inspeccionado.

El cliente Angular obtiene un ticket por HTTP usando Bearer token y luego abre WebSocket con el ticket en la URL. Ante cierre intenta reconectar con un retardo fijo de cinco segundos. No se observó backoff exponencial con jitter ni un protocolo de replay en ese cliente.

La sesión, Global Account, TenantMembership y estado del Tenant se validan durante el handshake. En el handler WebSocket inspeccionado no se observa una revalidación periódica de sesión ni una notificación explícita de revocación para cerrar conexiones ya abiertas. La prueba SSE de templates no cubre este WebSocket; la revocación de sockets sigue siendo una brecha que Lite debe resolver.

Límites de escalabilidad:
- tickets, conexiones y suscriptores viven en memoria de una instancia;
- el event bus también es local;
- un evento producido en una réplica no se entrega automáticamente a sockets conectados a otra;
- los límites globales de conexiones son globales solo dentro del proceso Fastify.

Evidencia:
- `src/plugins/notifications/notifications.plugin.ts`: `197430eb3f1a0ae5af54bd4c37d74321cf696357`.
- `src/core/realtime-limits.ts`: `0c9fc782787c92ce4c50f23aa09fec802026d388`.
- `apps/web/src/app/notifications/notification-center.component.ts`: `9432ccabd20edb226944c0dcfcd3b42e8c166a7b`.
- `src/plugins/messages/messages.plugin.ts`: `0bbdf25610ec700cf440876bad4710a084037d0e`.

### 3.4 SSE para cambios de templates

El plugin Auth ofrece un flujo Server-Sent Events para cambios de templates:
- el cliente solicita un ticket público o autenticado mediante HTTP;
- el ticket es de un solo uso, con TTL de 30 segundos, y se vincula a IP y, en el caso privado, a claims/usuario;
- `GET /templates/events` consume el ticket y envía un snapshot inicial;
- los cambios posteriores se escriben a los suscriptores de un `Map` local indexado por tenant;
- se envía un comentario keep-alive cada cinco segundos;
- para los streams privados se vuelve a resolver el contexto de tenant en el heartbeat y se cierra el stream si deja de ser válido;
- el flujo no emite campos SSE `id:` ni implementa historial/replay de cambios.

El cliente obtiene el ticket por HTTP y usa `EventSource`. Ante error cierra el stream y solicita un ticket nuevo tras una espera fija de tres segundos. El stream es una mejora de interfaz: la selección y preferencias se consultan y persisten mediante HTTP.

Este transporte tampoco distribuye actualizaciones entre instancias: el mapa de suscriptores y el broadcast están dentro del proceso que recibió la petición.

Evidencia:
- `src/plugins/auth/auth.plugin.ts`: `6ca47df7d351b31461d522c183557e151a5df3ab`.
- `src/core/realtime-limits.ts`: `0c9fc782787c92ce4c50f23aa09fec802026d388`.
- `apps/web/src/app/templates/template-engine.service.ts`: `debb06b25bab60066c125cf94991297f8a5941cb`.

### 3.5 Conclusión de la auditoría

Bee Cuore tiene mecanismos útiles de referencia —HTTP, event bus namespaced, WebSocket, SSE, tickets de un solo uso y límites de conexión—, pero la entrega realtime observada está ligada al proceso local. No se encontró en los archivos revisados un broker/pub-sub distribuido, un registro durable genérico de eventos ni un protocolo común de replay para las conexiones.

La auditoría no demuestra que todos los módulos de Bee Cuore carezcan de otros mecanismos de integración; el alcance aquí son los archivos enumerados y los flujos identificados.

### 3.6 Inventario de eventos y cobertura de pruebas revisada

Se amplió la lectura estática a los archivos de plugin de primera parte bajo `src/plugins/**`. Los usos explícitos de `ctx.events.emit/on` identificados son:

| Evento | Productor | Consumidor | Observación |
|---|---|---|---|
| `bee.started` | `src/index.ts` y `src/plugins/hello.plugin.ts` | `hello.plugin.ts` | Evento de ciclo de vida local/compartido. |
| `auth.login` | `auth.plugin.ts` | `notifications.plugin.ts` | Crea una notificación de seguridad. |
| `notification.request` | `messages.plugin.ts` | `notifications.plugin.ts` | Solicita persistir una notificación. |
| `messages.realtime` | `messages.plugin.ts` | `notifications.plugin.ts` | Mismatch de namespace descrito en 3.2; falta prueba que lo confirme. |
| `membership.status.changed` | `organizations.plugin.ts` | `connected-devices.plugin.ts` | Revocación/actualización del ciclo de vida de dispositivos conectados. |
| `subscription.updated` | `marketplace.plugin.ts` | No se identificó consumidor en los archivos de plugin de primera parte inspeccionados | Puede ser consumido fuera de ese conjunto; no asumir que carece de consumidores. |
| `plugin.entitlement.updated` | `marketplace.plugin.ts` | No se identificó consumidor en los archivos de plugin de primera parte inspeccionados | Mismo límite de alcance. |
| `hello.ready` | `hello.plugin.ts` | No se identificó consumidor en los archivos de plugin de primera parte inspeccionados | Evento namespaced local; parece demostrativo. |

El evento `membership.status.changed` sí figura en la lista explícita de eventos compartidos del arranque. `notification.request`, `auth.login` y `bee.started` también están compartidos. `hello.ready`, `subscription.updated` y `plugin.entitlement.updated` no aparecen en esa lista, por lo que conservan namespace de plugin salvo que exista otro mecanismo fuera del bus inspeccionado.

**Pruebas encontradas (no ejecutadas):**

- `test/realtime-limits.test.ts`: cubre expiración, uso único y capacidad de tickets, churn de tickets y cuotas por IP/usuario/límite agregado del servidor.
- `test/notifications.integration.test.ts`: cubre autorización HTTP, aislamiento de notificaciones entre tenants, lectura/contador/marcado idempotente y emisión de un ticket WebSocket con TTL esperado. No abre un socket ni comprueba entrega de `notification:new` o `message:new`.
- `test/auth.integration.test.ts`: abre streams SSE, comprueba snapshot inicial, límites de conexiones por usuario y cierre del stream privado después de revocar la sesión. No comprueba replay/cursor ni distribución entre instancias.
- No se identificó un test dedicado a `BeeEventBus` ni una prueba que cubra el emparejamiento productor/consumidor de `messages.realtime`.
- `test/notifications.integration.test.ts` no abre un socket: solo comprueba que el endpoint emite un ticket con TTL de 30 segundos. No se identificó una prueba de entrega `notification:new`/`message:new` ni de cierre de WebSocket por logout, revocación de sesión o cambio de membership.

**Frontend identificado en esta revisión:**

- `notification-center.component.ts` consume WebSocket para notificaciones y reconecta con retardo fijo.
- `template-engine.service.ts` consume SSE para cambios de templates y solicita un ticket nuevo tras fallo.
- `messages-inbox.component.ts` se declara expresamente como preview: la UI usa conversaciones de muestra y el envío/recepción no está conectado. Por separado, `messages.plugin.ts` sí contiene endpoints backend persistentes para conversaciones/mensajes y emite eventos de entrega; no debe confundirse esa implementación parcial del backend con una experiencia de mensajería integrada y operativa en el frontend.

Esta revisión cubre los consumidores de los flujos realtime ya identificados y el inventario de llamadas explícitas al event bus en plugins de primera parte. No equivale a una búsqueda dinámica exhaustiva de cualquier uso indirecto de APIs de navegador dentro de paquetes externos.

Evidencia adicional:
- `src/plugins/connected-devices/connected-devices.plugin.ts`: `34f5b7c83fa58322d02bba5dbfc5eb02fc476645`.
- `src/plugins/organizations/organizations.plugin.ts`: `1e21d130d95b364c6d61f66cfbfd0dd718ec11d2`.
- `src/plugins/marketplace/marketplace.plugin.ts`: `af9cccead28e79817c0dd216970706a077cc8b3e`.
- `src/plugins/hello.plugin.ts`: `034cfb06f5ca9f6fd587ad50e6556f61b96410ac`.
- `test/notifications.integration.test.ts`: `55d3aa24f4dc9cd47c3aaf29d217c9bf98ac9a2d`.
- `test/auth.integration.test.ts`: `ea4797d1f803ac4c5725dd976e62c86330142da5`.
- `test/realtime-limits.test.ts`: `94f12edda5e854f18db20e84e3ab30468acec984`.
- `apps/web/src/app/messages/messages-inbox.component.ts`: `8ea2ae4ce8caece777443e2560a081d5112783c6`.

## 4. Arquitectura propuesta para Lite

### 4.1 Separar cuatro responsabilidades

1. **Domain Event Publisher:** acepta eventos declarados por una capacidad autorizada. Valida namespace, schema, tamaño, límites y permisos.
2. **Event Delivery Adapter:** distribuye eventos a los consumidores registrados. Puede tener implementación local en una instalación de una instancia y una implementación compartida cuando haya varias réplicas.
3. **Realtime Gateway:** mantiene conexiones SSE/WebSocket, autentica y autoriza suscripciones, aplica límites y entrega mensajes a clientes conectados.
4. **Durable Event Store / Outbox:** conserva los eventos cuya entrega o recuperación sea necesaria. No todos los eventos internos necesitan persistencia; la política debe distinguir eventos efímeros de eventos críticos.

Estas responsabilidades no deben quedar acopladas a MongoDB, Redis, AWS, Azure, Fastify ni Angular en el dominio.

### 4.2 Contrato de evento

Todo evento de plataforma o módulo que atraviese límites de proceso deberá tener un envelope versionado, como mínimo:

| Campo | Función |
|---|---|
| `eventId` | Identificador único para deduplicación |
| `eventType` | Nombre namespaced, por ejemplo `messages.message-created` |
| `schemaVersion` | Versión del payload |
| `occurredAt` | Instante UTC de creación |
| `producer` | Módulo/capacidad que lo publica |
| `tenantId` | Tenant derivado del contexto autenticado del servidor, cuando el evento tenga ámbito organizativo |
| `correlationId` | Trazabilidad de una petición o flujo |
| `causationId` | Evento/comando que originó el evento, si aplica |
| `payload` | Datos mínimos necesarios para el consumidor |

Reglas:
- no incluir access tokens, refresh tokens, secretos ni credenciales;
- evitar datos personales o contenido completo si basta con un identificador opaco;
- validar el schema en publicación y consumo;
- limitar tamaño, frecuencia y número de suscripciones;
- versionar cambios incompatibles;
- propagar correlación y contexto de seguridad sin convertir el payload en una credencial;\n- derivar `tenantId` del contexto validado del host; un módulo no puede asignar el ámbito de otro Tenant ni usar un valor enviado por el cliente como prueba de pertenencia;
- deduplicar por `eventId` en consumidores que produzcan efectos.

Los contratos `events.publish.v1` y `events.subscribe.v1` del runtime compartido siguen siendo la puerta de entrada para módulos. Este documento no crea una API paralela para ellos ni un segundo bus de eventos.

### 4.3 Eventos efímeros y eventos durables

No todos los eventos requieren el mismo tratamiento:

- **Efímeros:** presencia, indicador de escritura o actualización visual no crítica. Pueden perderse; el cliente vuelve a consultar estado.
- **Durables:** mensaje creado, notificación persistida, cambio de permisos, estado de un job o transición que un consumidor debe procesar. Deben poder recuperarse desde persistencia/outbox o desde el recurso de dominio.
- **Señales realtime:** avisos para que la interfaz invalide/refresque datos. No sustituyen la persistencia del evento de dominio.

Para evitar la ventana de fallo entre guardar un cambio y publicar su evento, los eventos durables deberán usar outbox transaccional o un mecanismo equivalente soportado por el almacenamiento elegido. La implementación concreta depende de la base de datos y su capacidad transaccional; no se presupone MongoDB.

### 4.4 Gateway realtime

El gateway debe ser una capacidad del core compartido y no propiedad de cada módulo. Los módulos declaran topics/eventos permitidos y sus permisos; el host:
- autentica la solicitud de conexión;
- valida Global Account, sesión, TenantMembership/contexto Tenant, estado del Tenant y permisos;
- autoriza cada topic y filtra por ámbito;
- emite un ticket corto, de un solo uso y limitado a una audiencia/stream;
- limita conexiones por usuario, IP y sistema;
- aplica heartbeat, cierre ordenado y limpieza de recursos;
- rechaza mensajes cliente-servidor no declarados;
- no expone secretos en query strings, logs ni telemetría.

El ticket debe permitir que EventSource y clientes WebSocket completen el handshake sin incluir el access token en la URL. Debe quedar ligado a la sesión y al ámbito de autorización, con expiración breve y consumo atómico. La vinculación estricta a IP se evaluará frente a proxies, redes móviles y balanceadores; no se copiará sin validar su efecto.

La conexión no congela los permisos en el momento del handshake. Lite debe utilizar Revocation Coordinator y el registro de conexiones compartido para propagar revocación de sesión/cuenta/membership/tenant a conexiones abiertas, y establecer un límite máximo de revalidación si el transporte no recibe invalidaciones inmediatas.

### 4.5 Transporte

**Decisión documental v1 recomendada: SSE para push unidireccional del navegador; WebSocket queda aplazado** hasta que exista un caso de uso bidireccional real que no pueda resolverse razonablemente con HTTP + SSE.

- HTTP es el canal para comandos, consultas, autenticación y recuperación del estado.
- SSE comunica que un recurso cambió; el cliente vuelve a consultar el snapshot autorizado por HTTP.
- WebSocket no se convierte en RPC genérico ni permite que módulos gestionen sockets directamente.
- Antes de habilitar SSE en producción deben verificarse HTTP streaming, proxy/balanceador, límites, cierre por revocación, reconexión y cierre ordenado.

Esta recomendación evita mantener dos gateways y dos modelos de conexión desde el inicio. Puede revisarse si aparecen requisitos bidireccionales medibles.

### 4.6 Reconexión, cursor y recuperación

Para eventos durables:
- cada evento entregable tiene ID monotónico o cursor opaco dentro de su stream;
- el cliente conserva el último cursor confirmado;
- tras reconectar, el servidor valida que el cursor pertenece al usuario/tenant y ofrece replay desde ese punto;
- si el cursor ha expirado o no es recuperable, el servidor devuelve una señal de reset y el cliente obtiene un snapshot HTTP completo;
- el cliente deduplica por ID y no asume orden global entre topics distintos.

Para eventos efímeros basta reconectar y refrescar el estado actual. No se prometerá entrega exactamente una vez por el mero hecho de usar WebSocket o SSE.

La política de reintentos tendrá backoff exponencial acotado y jitter, respetará límites del servidor, distinguirá fallos temporales de errores de autorización y evitará bucles rápidos tras credenciales inválidas.

### 4.7 Multi-instancia y cloud

Para soportar varias réplicas:
- el gateway de cualquier instancia debe poder recibir eventos originados en otra;
- el adaptador de entrega debe distribuir eventos a los gateways suscritos;
- los tickets y límites que deban ser globales no pueden depender exclusivamente de un `Map` local;
- las sesiones persistidas siguen siendo la fuente de verdad;
- el balanceador debe admitir el transporte elegido, timeouts apropiados, drenaje y cierre ordenado;
- el despliegue no debe requerir sticky sessions como sustituto de un bus compartido;
- la indisponibilidad del transporte push no debe bloquear operaciones HTTP ni corromper datos.

No se selecciona tecnología de broker ni servicio cloud en esta fase. Se definirán ports y criterios de contrato antes de comparar proveedores.

## 5. Límites con otras funcionalidades

| Área | Responsabilidad propia | No duplicar aquí |
|---|---|---|
| Identidad y cuentas | Sesiones, MFA, revocación y recuperación | Modelo de autenticación |
| Tenant/organización | Ámbito organizativo y membership | Resolución de tenant |
| Motor de módulos | Manifiestos, capacidades y permisos `events.*` | Segundo runtime de módulos |
| Jobs del core/módulos | Ejecución durable de trabajos largos | Cola alternativa para jobs |
| Instalación y operación | Despliegue, salud, estado compartido y operación multi-instancia | Repetir backup/migraciones/worker |
| API/SDK | Contratos públicos HTTP y cliente para consumidores | Catálogo paralelo de eventos |

## 6. Criterios de aceptación

- Dos módulos autorizados pueden publicar y consumir un evento versionado mediante el host, sin acceder al mapa interno del bus.
- Un módulo no puede suscribirse a topics no declarados o no autorizados.
- Los eventos respetan aislamiento por Tenant y permisos al publicar y al entregar; location scope adicional se aplica solo cuando el dominio lo declara.
- El contenido de eventos no incluye tokens, secretos ni datos no necesarios.
- La pérdida de una conexión no pierde el estado persistido ni impide recuperarlo por HTTP.
- Un evento durable puede recuperarse después de reiniciar un proceso o cambiar de instancia.
- Los consumidores toleran duplicados y eventos fuera de orden cuando el contrato no garantiza orden.
- Un usuario que cierra sesión o pierde membership deja de recibir datos protegidos dentro del límite de revocación definido.
- Una instancia puede recibir un evento producido en otra sin sticky sessions.
- Los tickets son de un solo uso, breves, ligados a sesión/audiencia y no contienen credenciales reutilizables.
- La caída del sistema push no bloquea operaciones HTTP ni jobs.
- Los límites de conexiones y publicación se aplican de forma coherente en instalación single-instance y multi-instance.
- El apagado/drain cierra conexiones y libera recursos sin aceptar nuevos streams durante el cierre.
- La reconexión usa backoff y recuperación por cursor/snapshot según el tipo de evento.
- Las pruebas cubren autorización, aislamiento, revocación, duplicados, pérdida de conexión, reinicio y dos instancias.

## 7. Decisiones pendientes

1. Casos de uso realtime de v1: notificaciones, mensajes, cambios de configuración, progreso de jobs y presencia.
2. Qué eventos son efímeros y cuáles durables, y cuánto tiempo se retienen.
3. Si v1 necesita replay genérico o si algunos flujos pueden recuperarse mediante snapshot HTTP.
4. Transporte inicial: SSE, WebSocket o ambos, según los casos reales.
5. Mecanismo de outbox/entrega compartida y tecnología del adaptador multi-instancia.
6. Política de revocación y frecuencia máxima de revalidación de conexiones.
7. Cuotas por cuenta, Tenant, IP, instancia y sistema.
8. Compatibilidad con proxy/balanceador, timeouts y estrategia de drenaje.
9. API/SDK para consumidores externos y módulos frontend.
10. Métricas, trazas, logs y política de datos sensibles.

No se elige Redis, Kafka, RabbitMQ, NATS, MongoDB Change Streams ni un servicio cloud sin comparar requisitos, soporte operativo y coste.

## 8. Evidencia y límites de auditoría

Repositorio `alexandre-aparicio/bee-cuore`, rama `agente-dos` (evidencia histórica V1; solo lectura):

| Archivo | Blob SHA |
|---|---|
| `src/index.ts` | `d634f698bd801886b61512dc670024b2fd55cbbf` |
| `src/core/event-bus.ts` | `ea647a56a17f1dbe1762854396adc7067584dd6e` |
| `src/core/plugin-manager.ts` | `202cc6fa97de58cf6396a79bd86d3b829869fcd6` |
| `src/core/types.ts` | `013ae5344a91e81d2a67855e998ba2cacc4b2c24` |
| `src/core/realtime-limits.ts` | `0c9fc782787c92ce4c50f23aa09fec802026d388` |
| `src/plugins/auth/auth.plugin.ts` | `6ca47df7d351b31461d522c183557e151a5df3ab` |
| `src/plugins/auth/auth.guard.ts` | `3f211a5eef7f4e4eacd6a654b3a475da93ef06bd` |
| `src/plugins/notifications/notifications.plugin.ts` | `197430eb3f1a0ae5af54bd4c37d74321cf696357` |
| `src/plugins/messages/messages.plugin.ts` | `0bbdf25610ec700cf440876bad4710a084037d0e` |
| `apps/web/src/app/notifications/notification-center.component.ts` | `9432ccabd20edb226944c0dcfcd3b42e8c166a7b` |
| `apps/web/src/app/templates/template-engine.service.ts` | `debb06b25bab60066c125cf94991297f8a5941cb` |
| `apps/web/src/app/plugins/plugin-frontend-registry.service.ts` | `349a1be8e17b56a812f2df25f46916a51541b64e` |

También se contrastaron:
- `docs/features/module-engine/module-runtime-contract.md`, que ya declara `events.publish.v1` y `events.subscribe.v1`;
- `docs/features/installation-operations/installation-operations-architecture.md`, sección de estado compartido y multi-instancia;
- `docs/01-architecture/identity-and-accounts.md`, contrato de sesiones y autorización.

No se ejecutaron pruebas, builds, CI ni despliegues. Las incidencias identificadas son hallazgos de inspección estática y requieren pruebas para confirmar comportamiento en ejecución.

## 9. Propuesta de decisiones para v1

Esta sección convierte los hallazgos de la auditoría en una recomendación concreta. **Es una propuesta para ratificar**, no una decisión implementada ni una selección de proveedor.

### 9.1 Alcance realtime inicial

Los flujos realtime de primera versión deben limitarse a casos que tengan una fuente de verdad HTTP:

- notificaciones persistidas: avisar de nuevas notificaciones y refrescar lista/contador;
- cambios de configuración que ya dispongan de endpoint de lectura: invalidar/refrescar la vista;
- estado de operaciones largas: consultar el job durable y recibir señales de progreso si el caso lo requiere.

La mensajería en tiempo real no se incluye por el mero hecho de existir una preview en Bee Cuore. La UI de mensajes auditada es una preview con datos de muestra y sin envío/recepción conectado. El backend de mensajes sí contiene persistencia y endpoints de conversaciones/mensajes, pero su integración frontend y la entrega realtime efectiva no están acreditadas; antes de incluir mensajería en el alcance v1 hay que cerrar esa integración y resolver el mismatch de evento descrito en 3.2.

### 9.2 Transporte recomendado: SSE primero

Se recomienda **SSE como único transporte push de navegador en v1**:

- el navegador recibe actualizaciones unidireccionales del servidor;
- los comandos y las mutaciones continúan por HTTP;
- la interfaz obtiene el snapshot mediante HTTP y usa SSE para saber cuándo refrescarlo;
- WebSocket queda aplazado hasta que exista un caso de uso bidireccional real que no pueda resolverse razonablemente con HTTP más SSE.

Esta decisión evita mantener dos gateways, dos modelos de autenticación y dos estrategias de reconexión desde el inicio. No impide añadir WebSocket más adelante detrás del mismo contrato de eventos y autorización.

### 9.3 Recuperación sin replay genérico inicial

Para los flujos v1 basados en invalidación/snapshot:

1. el cliente carga el recurso por HTTP;
2. abre el stream SSE autenticado;
3. al recibir una señal, vuelve a consultar el recurso afectado;
4. al reconectar, vuelve a cargar el snapshot antes de considerar sincronizada la vista.

Con este patrón, las señales SSE pueden ser efímeras: perder una señal no pierde el dato persistido. No se recomienda construir un Event Store genérico ni replay con cursor en v1 si todos los consumidores iniciales pueden recuperar un snapshot autorizado por HTTP.

Si aparece un caso que requiera procesar cada transición, historial reproducible o recuperación incremental, deberá clasificarse como evento durable y especificar retención, cursor y outbox de forma explícita. Los efectos de negocio críticos no deben depender de una conexión SSE.

### 9.4 Distribución multi-instancia

El contrato del host debe separar publicación y entrega para que el adaptador local pueda sustituirse por uno compartido. Antes de habilitar varias réplicas, el adaptador compartido debe permitir que un evento originado en cualquier instancia llegue a los gateways que mantienen los streams interesados.

La memoria local puede usarse para conexiones activas de cada gateway, pero nunca como mecanismo único de distribución. No se selecciona todavía Redis, broker, base de datos ni servicio cloud. La decisión se tomará al elegir el perfil de infraestructura y medir volumen, latencia, disponibilidad y coste.

La capacidad de distribución multi-instancia debe probarse con dos instancias antes de declarar soportado ese modo de despliegue. No se requiere introducir Kubernetes ni un broker específico en la instalación inicial.

### 9.5 Seguridad y ciclo de vida de streams

- El access token nunca viaja en la URL del stream.
- El cliente solicita por HTTP un ticket aleatorio, corto, de un solo uso, consumido atómicamente y vinculado a sesión, usuario, tenant y audiencia.
- El servidor autoriza el stream y cada topic; el cliente no elige ámbitos arbitrarios.
- La revocación de sesión, logout, desactivación de usuario, suspensión de organización o cambio de membership debe cerrar o invalidar los streams afectados.
- Si no existe invalidación inmediata distribuida, debe existir revalidación periódica con un límite máximo de exposición definido antes de implementar.
- Se aplican límites por usuario, tenant, IP y sistema; la política debe distinguir límites locales del gateway y cuotas globales.
- El cierre ordenado de instancia impide nuevas conexiones, termina streams y permite reconexión contra otra réplica.

Los TTL, cuotas y periodos exactos se fijarán con el perfil operativo y pruebas de carga, no copiando los valores de Bee Cuore.

### 9.6 Outbox y durabilidad: cuándo sí y cuándo no

No se necesita un outbox para una señal que solo provoca una consulta HTTP y cuya fuente de verdad ya se ha persistido. Sí será necesario un outbox transaccional o mecanismo equivalente cuando un evento durable deba garantizar que un cambio persistido origine trabajo downstream recuperable, sin depender de que el proceso siga vivo entre ambas operaciones.

La ejecución durable de trabajos continúa usando el contrato de jobs ya definido para el core y el runtime de módulos; no se crea una cola paralela en esta feature.

### 9.7 Resumen de recomendación

| Decisión | Recomendación v1 | Estado |
|---|---|---|
| Canal funcional | HTTP para consultas y comandos | Propuesta |
| Push de navegador | SSE | Propuesta |
| WebSocket | Diferido hasta caso bidireccional demostrado | Propuesta |
| Recuperación | Snapshot HTTP tras conexión/reconexión | Propuesta |
| Replay genérico/cursor | No en v1 si los snapshots cubren los casos | Propuesta |
| Persistencia de notificaciones y dominio | Fuente de verdad durable por HTTP | Principio |
| Outbox | Solo para eventos durables con efectos downstream | Propuesta |
| Distribución multi-instancia | Adaptador compartido intercambiable antes de escalar | Requisito |
| Broker/proveedor | No seleccionado | Pendiente |
| Revocación de streams | Invalidación inmediata preferida y revalidación como límite de seguridad | Requisito; mecanismo pendiente |

La especificación v1 queda cerrada como recomendación arquitectónica para los casos iniciales descritos. Si el producto incorpora mensajería integrada u otro flujo bidireccional, deberá revisarse el alcance antes de implementar.

### 3.7 Límite de módulos dinámicos y frontend registrado

Se inspeccionaron también el runtime de paquetes y el registro frontend para delimitar qué puede hacer un módulo y qué no se ha podido confirmar:

- BeeDynamicPluginRuntime crea un servidor Fastify separado para cada paquete cargado, pero entrega al contexto del paquete base.events.forPlugin(pluginId). El bus continúa siendo el bus local del proceso y aplica namespace; no es un gateway realtime ni un transporte distribuido.
- El contexto backend de un paquete incluye server, events, mongoClient y los servicios host autorizados/registrados. No se encontró una fachada realtime específica en ese contexto.
- El registro frontend tipa BeePluginFrontendContext con tenantId, role, accessToken, section y presentation. En la lista de registros estáticos revisada solo aparece Documents. Esto demuestra que el contrato frontend de referencia contempla entregar el access token a una integración registrada, pero no demuestra que todos los paquetes ZIP reciban ese contexto ni que alguno abra sockets directamente.
- El runtime de paquetes no constituye un sandbox de seguridad del navegador: el contrato de Lite debe mantener las conexiones bajo control del host y no confiar en que un módulo frontend no pueda crear sus propios transportes.

**Consecuencia para Lite:** los módulos publican y consumen eventos mediante las capacidades events.* declaradas en el runtime. Para recibir actualizaciones del navegador, el host debe ofrecer una API/SDK de suscripción autorizada y mantener el ticket, el stream, la autorización y la reconexión fuera del código del módulo. No se deben pasar access/refresh tokens a módulos como mecanismo de autenticación realtime. Esta recomendación coincide con el principio de mínimo privilegio del runtime Lite y no introduce un segundo contrato de eventos.

Evidencia adicional:
- src/core/dynamic-plugin-runtime.ts: 4bc07d017985ce328e8b78220c908625ea893466.
- src/core/plugin-services.ts: eed4921bc64ca009c9812720a6b3eaddefe92430.
- apps/web/src/app/plugins/plugin-frontend-registry.service.ts: 349a1be8e17b56a812f2df25f46916a51541b64e.
- apps/web/src/app/plugins/plugin-frontend-registrations.ts: 6f3d2c4c10b771a7d6611c088c4c1ad97699eb8b.
- src/plugins/native-modules/native-modules.plugin.ts: c2f86ee63ea3a9b444cc1afbcb6ad3ae9d417f90.

La búsqueda de usos directos de WebSocket, EventSource o APIs equivalentes dentro de todos los paquetes externos y sus bundles no queda cerrada por esta inspección. Se mantiene como pendiente y no se infiere ausencia a partir de los archivos anteriores.

### 3.8 Alcance exacto de revocación probado

La lectura completa de la prueba `test/auth.integration.test.ts` (SHA `ea4797d1f803ac4c5725dd976e62c86330142da5`) permite precisar el alcance de la cobertura:

- La prueba abre un stream privado de templates, consume el snapshot inicial, marca como revocada la sesión persistida en `refresh_sessions` y comprueba que la siguiente lectura termina con `done === true`.
- La misma suite abre cinco streams simultáneos para el usuario y comprueba que el siguiente supera el límite con HTTP 429.
- Esto acredita revocación durante SSE de templates en el escenario probado; no acredita el cierre de sockets WebSocket de notificaciones.
- En `notifications.plugin.ts`, el handshake valida la sesión, pero el código revisado no instala un listener de revocación ni un ciclo de revalidación para los sockets ya aceptados.

Por tanto, el requisito Lite debe distinguir **SSE** y **WebSocket**: conservar el cierre probado en SSE y especificar/pruebar el mismo límite de revocación para cualquier WebSocket que se incorpore. La propuesta v1 SSE-first reduce el alcance inicial, pero no elimina este requisito de seguridad.

## Alineación normativa V2

Esta especificación define transporte, entrega y recuperación de eventos; no crea un bus, broker, sistema de tickets, autoridad de sesión ni política de autorización alternativos.

- [V2 — Execution Context y seguridad universal](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/execution-context-and-universal-security-enforcement.md).
- [V2 — ciclo de vida de credenciales y revocación](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/v1-auth-lifecycle-and-revocation-audit.md).
- [V2 — contrato universal Query + MCP](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/universal-module-data-query-and-mcp-integration-contract.md).
- [Runtime de módulos Lite](../module-engine/module-runtime-contract.md).
- [Identidad y cuentas Lite](../../01-architecture/identity-and-accounts.md).

Reglas:
1. Lite opera un Tenant por instalación y varias localizaciones dentro del Tenant.
2. El contexto se deriva del servidor; la suscripción no acepta Tenant ni location scope arbitrarios.
3. Los módulos publican/suscriben mediante las capacidades events.* del runtime compartido.
4. El host/gateway administra tickets, streams, autorización, límites, revalidación y cierre por revocación.
5. Los eventos durables con efectos downstream usan outbox durable; el bus local solo puede ser un adaptador de entrega.
6. HTTP sigue siendo la fuente funcional de consultas y comandos; SSE es la recomendación inicial para push unidireccional. WebSocket y replay genérico siguen sujetos a decisión.
7. La entrega push nunca sustituye Query Runtime ni concede autorización para leer el recurso.

**Estado:** alineación documental con los contratos compartidos; no acredita implementación ni pruebas de revocación/realtime en Lite.
