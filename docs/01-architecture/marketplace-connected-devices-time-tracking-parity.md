# Adopción Lite — Marketplace, Connected Devices y Time Tracking

- Edición: Bee Cuore Lite.
- Autoridad normativa: Bee Cuore V2, `lite-cuore-parity/marketplace-connected-devices-time-tracking-audit.md`.
- Tipo: adopción documental del contrato compartido; no certifica implementación.
- Perfil Lite: una instalación y exactamente un Tenant operativo, con varias localizaciones dentro de ese Tenant.

## 1. Regla común

Lite utiliza los mismos owners, APIs, DTOs, Query Specifications, Query Runtime, Bee MCP Runtime, Durable Job Runtime, Event Delivery Runtime, Execution Context y OpaqueReferenceCodec que Bee Cuore. No se permite una variante Lite de repositories, jobs, workers, adapters de credenciales ni consultas.

La diferencia de edición afecta a topología, distribución y entitlements. No altera ownership ni seguridad.

## 2. Marketplace y distribución

Lite adopta la separación normativa:
- catálogo/distribución de paquetes: autoridad de plataforma;
- instalación, activación, actualización y rollback: lifecycle del Tenant único;
- grants y entitlements: resolver compartido con scopes aplicables a instalación/Tenant/módulo/capacidad;
- jobs: Durable Job Runtime compartido.

Lite no necesita Control Plane SaaS multi-tenant ni catálogo de tenants cliente. Esto no autoriza a mezclar catálogo, instalación, entitlement y ejecución en un único owner. La instalación de un módulo no concede permisos ni sustituye ACL.

Los workers deben reconstruir contexto de servicio, validar instalación/dependencias/entitlement/readiness y reautorizar en el owner. Rollback y recuperación utilizan receipts, checkpoints e idempotencia.

## 3. Connected Devices

Connected Devices mantiene su ownership de dispositivos, pairing challenges y credenciales de dispositivo. Lite adopta los mismos controles de seguridad:
- secretos almacenados mediante hash, comparación constant-time;
- pairing de un solo uso y expiración;
- protección frente a replay;
- unicidad de credential/access/refresh token IDs;
- rotación y revocación;
- recuperación idempotente y cifrado de payloads sensibles;
- auditoría durable mediante Event Delivery Runtime.

La persistencia utiliza Query Runtime común. No se permite Mongo raw, helpers Db privados ni un dispatcher de auditoría que inspeccione colecciones del módulo.

La sesión de un dispositivo no se confunde con una sesión de usuario. Membership, capability, entitlement y autorización final se resuelven mediante sus owners.

## 4. Time Tracking

Time Tracking conserva sessions, schedules y corrections. Membership y Users siguen perteneciendo a sus authorities; Lite no duplica esos datos ni los consulta directamente.

El Query Runtime debe preservar:
- unicidad de sesión activa por usuario/Tenant;
- unicidad de corrección pending por evento;
- operation IDs e idempotencia;
- ownership de sesión y reautorización;
- scope Tenant derivado del Execution Context;
- concurrencia, recuperación y referencias opacas.

Time Tracking Connected es un adaptador consumidor de contratos compartidos; no puede introducir un runtime, repository o canal de persistencia alternativo.

## 5. Diferencias legítimas Lite / Bee Cuore

| Dimensión | Lite | Bee Cuore |
|---|---|---|
| Tenancy | Un Tenant por instalación | Múltiples Tenants aislados |
| Localizaciones | Varias dentro del Tenant único | Varias por Tenant |
| Marketplace / Control Plane | Lifecycle local; sin Control Plane SaaS multi-tenant | Catálogo y gobierno de plataforma más lifecycle tenant |
| Runtimes, owners y contratos | Idénticos | Idénticos |
| Connected Devices y Time Tracking | Mismos contratos y seguridad | Mismos contratos y seguridad |

## 6. Estado de evidencia

- **Contrato común:** adoptado documentalmente.
- **Hallazgos V1:** la auditoría de referencia detectó mezcla Platform/Tenant en Marketplace; acceso raw y lógica de credenciales fuera del repository en Connected Devices; consultas Users/Membership desde Time Tracking.
- **Conformidad de implementación Lite:** no acreditada.
- **Paridad runtime:** no demostrada.
- **Cobertura de auditoría:** parcial; no representa todos los workers, rutas, scripts ni imports dinámicos.

Solo documentación y lectura estática. Sin cambios de código funcional, tests, builds, migraciones, Actions o workflows.
