# Paridad de ownership y contratos entre módulos — adopción Lite

- Edición: Bee Cuore Lite.
- Rama: `main`.
- Fase: Paridad arquitectónica Bee Cuore / Bee Cuore Lite.
- Tipo: contrato documental; no certifica implementación.
- Autoridad normativa: Bee Cuore V2.

## 1. Regla común

Lite utiliza exactamente los mismos owners de dominio, contratos, Query Runtime, Bee MCP Runtime, Durable Job Runtime y Event Delivery Runtime que Bee Cuore. No se permite una variante Lite de repositories, query builders, registries MCP, colas, schedulers, buses o autoridades de identidad.

La diferencia Lite es de perfil de despliegue y distribución: una instalación y exactamente un Tenant operativo, con posibilidad de múltiples localizaciones dentro de ese Tenant. No cambia ownership, APIs, DTOs, Query Specifications ni runtimes.

## 2. Mapa de ownership adoptado

| Dominio | Owner compartido | Regla para módulos Lite |
|---|---|---|
| Global Account / Account Identity Link | Bee Accounts | No consultar directamente memberships ni parties. |
| Credentials / MFA / recovery | Credential Authority | No duplicar credenciales en módulos. |
| Sessions / refresh / revocation | Session Authority | Realtime y workers validan sesión mediante contrato. |
| Tenant Membership | Membership Authority | No leer ni escribir colecciones de memberships. |
| Person/Business Parties | Bee Identity | Consumir comandos/queries de Identity. |
| Party Relationships | Bee Relationships | No manipular relaciones desde Organizations u otros módulos. |
| Business organizations / units | Bee Organizations | No apropiarse de parties ni memberships globales. |
| Teams / team membership | Teams | Políticas y auditoría se consumen mediante sus owners. |
| Resource access / ACL | Access & Policy Authority + owner del recurso | La autorización final permanece en el owner del recurso. |
| Notifications | Notifications | Los módulos publican comandos/eventos; no insertan en la colección de notificaciones. |
| Tenant / locations / context | Tenant & Organization Authority | Scope derivado del Execution Context. |

Los módulos pueden orquestar operaciones cross-owner, pero nunca adquieren ownership por compartir instalación, base de datos o Tenant.

## 3. Obligaciones de interacción

Toda operación cross-owner debe usar:
- contrato público tipado y versionado;
- Execution Context confiable con scope Platform/Tenant/location;
- autorización y reautorización en el owner;
- DTOs y referencias opacas comunes;
- idempotency key para comandos reintentables;
- receipts/checkpoints para sagas y operaciones asíncronas;
- errores tipados, correlation ID y audit;
- atomicidad declarada: transacción local, saga/compensación o commit marker/outbox;
- reconciliación de uncertain writes.

El Query Runtime es la única vía de persistencia para todos los módulos. La autorización no puede saltarse invocando Query Runtime directamente.

## 4. Diferencias legítimas de edición

| Aspecto | Lite | Bee Cuore |
|---|---|---|
| Tenancy | Una instalación, exactamente un Tenant operativo | Multi-Tenant, aislamiento entre Tenants |
| Localizaciones | Varias dentro del único Tenant | Varias dentro de cada Tenant según plan/capacidad |
| Super Organization / Super Admin | No requiere un Tenant cliente ficticio | Ámbito de plataforma separado de los Tenants clientes |
| Distribución | Módulos oficiales instalables y derechos propios | Módulos de sistema y módulos distribuibles según catálogo |
| Runtimes, owners y contratos | Idénticos | Idénticos |

Los entitlements, licencias y disponibilidad de módulos no sustituyen identidad, membership, permisos ni ACL.

## 5. Hallazgos V1 que Lite debe evitar

La auditoría estática de la referencia V1 identificó estas superficies legacy:
- Auth mezcla usuarios, sesiones, MFA y Tenant context; mantiene fallback de Tenant `default`.
- Bee Accounts accede directamente a Membership e Identity Parties.
- Bee Organizations accede directamente a Parties y Relationships.
- Teams mezcla datos propios con políticas y auditoría de otros owners.
- Notifications resuelve sesiones/contexto y referencias de otros dominios directamente.

Estas observaciones son deuda de la referencia V1 y requisitos de migración. No son evidencia de que Lite reproduzca esos problemas.

## 6. Conformidad

Lite solo puede declararse conforme cuando el árbol de software de la edición demuestre:
1. Un único owner por agregado/colección.
2. Ausencia de acceso directo cross-owner.
3. Query Specifications + Repository Contract en todos los módulos.
4. Scope derivado del Execution Context; nunca Tenant arbitrario.
5. Bee MCP Client y Tool Provider Contract para toda integración MCP.
6. Durable Job Runtime y Event Delivery Runtime compartidos.
7. Autorización final en el owner y políticas centralizadas sin bypass.
8. OpaqueReferenceCodec común.
9. Índices, TTL, transacciones, idempotencia, outbox y retención preservados.
10. Pruebas posteriores de contrato, aislamiento y recuperación en la fase de implementación.

## 7. Estado de evidencia

- **Contrato adoptado documentalmente:** sí.
- **Ownership por dominio definido:** sí, como objetivo normativo compartido.
- **Conformidad de implementación Lite:** no acreditada.
- **Ausencia de implementación Lite:** no afirmada; el repositorio documental inspeccionado no basta para concluirlo.
- **Paridad runtime con Bee Cuore:** no demostrada.

Esta adopción no crea un core alternativo ni una implementación especial para Lite. La fuente normativa es Bee Cuore V2; si los documentos de edición discrepan, se corrige la adaptación Lite.

Solo documentación y lectura estática. Sin cambios de código, tests, builds, migraciones, GitHub Actions ni workflows.
