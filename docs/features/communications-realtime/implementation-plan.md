# Feature: comunicaciones y tiempo real de Bee Cuore Lite

## Estado

- **Rama:** `feat/communications-realtime`.
- **Referencia:** Bee Cuore `agente-dos`.
- **Tipo:** capacidad transversal de comunicación y entrega de eventos.
- **Estado:** auditoría inicial y propuesta arquitectónica; no implementado ni verificado en Lite.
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
- [x] Revisar las pruebas existentes de tickets, WebSocket, SSE y autorización; documentar su cobertura sin ejecutarlas.
- [x] Revisar los consumidores frontend de los flujos realtime identificados (notificaciones y templates) y confirmar que la bandeja de mensajes actual es una preview sin transporte conectado.
- [ ] Completar una búsqueda adicional de usos indirectos de APIs realtime en paquetes externos y módulos cargados dinámicamente.
- [ ] Confirmar el comportamiento de cierre/revocación de sockets mediante pruebas en la referencia.

## Plan de trabajo

### Fase 1. Cerrar auditoría de referencia

1. Completar la búsqueda de usos indirectos de APIs realtime en módulos externos y frontend dinámico.
2. Verificar con pruebas la inconsistencia de namespace de `messages.realtime`.
3. Verificar cierre de conexiones ante logout, revocación, desactivación de usuario y cambio de membership.
4. Confirmar si existen consumidores externos para `subscription.updated` y `plugin.entitlement.updated`.
5. Documentar hallazgos adicionales sin corregir código de Bee Cuore.

**Criterio de salida:** inventario estático de primera parte y cobertura de pruebas existentes documentados; pendientes las verificaciones dinámicas de namespace, revocación y consumidores externos.

### Fase 2. Cerrar contratos de Lite

1. Definir envelope y versionado de eventos.
2. Clasificar eventos efímeros y durables.
3. Definir autorización de publicación, suscripción y entrega.
4. Definir outbox/replay o recuperación HTTP para eventos durables.
5. Definir ports de publicación, suscripción y entrega realtime.
6. Definir estrategia de tickets, revocación, cuotas y cierre.
7. Elegir transporte inicial con base en casos de uso reales.
8. Comparar mecanismos de distribución multi-instancia sin fijar proveedor prematuramente.

**Criterio de salida:** decisiones v1 coherentes con el runtime de módulos, identidad y operación multi-instancia.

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
