# Feature: comunicaciones y tiempo real de Bee Cuore Lite

## Estado

- **Rama:** `feat/communications-realtime`.
- **Referencia:** Bee Cuore `agente-dos`.
- **Tipo:** capacidad transversal de comunicación y entrega de eventos.
- **Estado:** auditoría documental cerrada y especificación v1 definida; no implementado ni verificado en Lite.
- **Dependencias:** identidad y cuentas, Tenant, motor universal de módulos, instalación/operación y contratos de API.

## Objetivo

Definir un contrato único para comunicación HTTP, eventos internos y entrega realtime a clientes, que funcione en una instalación de una instancia y pueda distribuirse entre varias réplicas sin depender de memoria local ni de sticky sessions.

## Especificación

- [Arquitectura de comunicaciones y tiempo real](communications-realtime-architecture.md)

## Límites para evitar duplicaciones

Esta feature no vuelve a especificar:
- identidad, autenticación, sesiones, MFA ni recuperación;
- tenant, organización, membership o permisos de negocio;
- manifiestos, capacidades, lifecycle y servicios públicos del runtime de módulos;
- ejecución durable de jobs, leases o scheduler;
- despliegue, backup, migraciones del core ni operación general.

El contrato de eventos del motor de módulos (`events.publish.v1` y `events.subscribe.v1`) es la interfaz de módulos. Esta feature concreta su entrega y su relación con HTTP y realtime; no crea un segundo mecanismo de plugins.

## Auditoría inicial realizada

- [x] Inspeccionar inicialización Fastify y registro global de WebSocket.
- [x] Inspeccionar event bus, namespaces y montaje aislado de plugins.
- [x] Inspeccionar flujo WebSocket de notificaciones y mensajes.
- [x] Inspeccionar flujo SSE de cambios de templates.
- [x] Inspeccionar tickets, límites y reconexión frontend.
- [x] Contrastar con el contrato de eventos del runtime de módulos.
- [x] Contrastar con la sección de estado compartido de instalación/operación.
- [x] Registrar una inconsistencia estática entre publicación y suscripción de `messages.realtime`, pendiente de prueba de integración.
- [x] Inventariar las llamadas explícitas al event bus en los plugins de primera parte y clasificar productores/consumidores conocidos.
- [x] Revisar las pruebas existentes de tickets, límites, SSE, autorización y WebSocket; documentar con precisión qué cubren y qué no, sin ejecutarlas.
- [x] Revisar los consumidores frontend de los flujos realtime identificados (notificaciones y templates); distinguir la UI de mensajes de muestra de los endpoints backend persistentes que aún no están integrados con esa UI.
- [x] Inspeccionar el contexto backend de paquetes dinámicos y el contrato del registro frontend para identificar límites y exposición de credenciales.
- [x] Delimitar el inventario estático a los consumidores de primera parte y al contrato frontend/backend de paquetes; documentar que no equivale a instrumentar bundles de terceros.
- [x] Confirmar por lectura de la suite que SSE privado de templates se cierra tras revocación de sesión y que se comprueban sus límites por usuario.
- [x] Documentar que no se encontró prueba de cierre/revocación de WebSockets; trasladar esa comprobación a los criterios de aceptación si se implementa WebSocket.

## Plan de trabajo

### Fase 1. Auditoría documental de referencia — cerrada

La auditoría estática cubre los productores/consumidores explícitos del event bus en plugins de primera parte, el gateway de notificaciones, el SSE de templates, los consumidores frontend identificados, los límites del runtime de paquetes y las suites de pruebas relacionadas.

Quedan fuera de esta auditoría documental: instrumentación de bundles externos, reproducción dinámica del mismatch de namespace, y prueba de cierre/revocación de sockets WebSocket. No se declaran resueltos ni se atribuye cobertura inexistente. Si se implementa la capacidad, estos puntos pasan a ser criterios de aceptación y pruebas de integración; no bloquean el cierre de la especificación.

**Criterio de salida:** inventario estático, limitaciones y cobertura existente documentados. Cumplido.

### Fase 2. Cerrar contratos de Lite

- [x] Redactar propuesta de envelope y versionado, reutilizando el contrato `events.*` del runtime.
- [x] Clasificar eventos efímeros, durables y señales realtime.
- [x] Definir principios de autorización de publicación, suscripción y entrega.
- [x] Proponer recuperación HTTP por snapshot y reservar outbox/replay para los casos que lo requieran.
- [x] Separar los ports de publicación, distribución y gateway realtime.
- [x] Definir requisitos de tickets, revocación, cuotas y cierre ordenado.
- [x] Recomendar SSE para push unidireccional inicial y diferir WebSocket hasta que exista un caso bidireccional real.
- [x] Establecer el requisito de adaptador compartido para multi-instancia sin seleccionar proveedor.
- [x] Cerrar la propuesta arquitectónica v1: HTTP para comandos/consultas, SSE para push unidireccional, snapshot HTTP para recuperación, WebSocket/replay genérico aplazados y adaptador compartido requerido antes de multi-instancia.

**Criterio de salida:** especificación documental v1 cerrada y coherente con el runtime de módulos, identidad y operación multi-instancia. Cumplido.

### Fase 3. Diseño técnico e implementación (requiere autorización)

1. Implementar interfaces y adaptador local.
2. Implementar gateway y cliente host sin exponer tokens a módulos.
3. Implementar entrega distribuida y mecanismo durable elegido.
4. Integrar eventos de dominio y consumidores autorizados.
5. Implementar reconexión, deduplicación y recuperación.
6. Integrar revocación de sesión y permisos.
7. Añadir métricas, logs y trazabilidad.

**Criterio de salida:** implementación intercambiable entre despliegue single-instance y multi-instance, con contratos probados.

### Fase 4. Verificación

1. Tests unitarios de envelope, schema, namespaces, tickets y deduplicación.
2. Tests de integración de autorización y aislamiento por organización.
3. Tests de pérdida de conexión, replay/snapshot y duplicados.
4. Tests de revocación durante una conexión abierta.
5. Tests con dos instancias: publicar en A y consumir desde cliente conectado a B.
6. Tests de caída del adaptador push sin pérdida de operaciones persistidas.
7. CI y prueba de despliegue controlado, registrando SHA y resultados.

**Criterio de salida:** evidencia reproducible de entrega y recuperación, tanto en una instancia como en varias.

## Riesgos principales

- Confiar en un event bus local y asumir que distribuye eventos entre réplicas.
- Confundir WebSocket/SSE con persistencia o entrega garantizada.
- Perder notificaciones entre escritura de dominio y publicación.
- Mantener sockets autorizados después de revocar una sesión.
- Exponer tokens en URLs, logs o payloads.
- Permitir que módulos abran conexiones o topics fuera del host.
- Introducir un broker sin necesidades medidas y aumentar la complejidad operativa.
- Duplicar el contrato de eventos ya definido por el runtime de módulos.

## Regla de trabajo

Esta rama contiene la especificación y el plan de comunicaciones. No modifica código funcional de Bee Cuore ni de Lite, no elige proveedor cloud/broker, no sincroniza otras ramas y no ejecuta despliegues. La implementación requiere autorización y criterios de aceptación cerrados.
