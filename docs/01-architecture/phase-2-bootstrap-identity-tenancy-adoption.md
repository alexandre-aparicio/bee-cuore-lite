# Fase 2 — adopción Lite de bootstrap, identidad y tenancy

- Autoridad normativa: Bee Cuore `v2`.
- Repositorio de adopción: `bee-cuore-lite`, rama `main`.
- Estado: Tenant Authority inicial implementado en el Core compartido; bootstrap e integración de distribución/ejecución Lite pendientes.
- Regla: no copiar ni bifurcar el Core para compensar la ausencia de runtime.

## 1. Perfil Lite no negociable

Una instalación Lite tiene exactamente un Tenant operativo y puede tener varias Locations dentro de ese Tenant. Customer Organization, Tenant y Location son entidades distintas. Super Organization y Platform Identity pertenecen al ámbito de plataforma y no se crean dentro de Lite. No se crea un Tenant técnico, huérfano o ficticio para representar al operador, a la plataforma ni a una localización.

La restricción single-tenant se aplica en el servidor y en todos los canales: API, comandos, importación, eventos, jobs, MCP, provisioning y herramientas administrativas. Ocultar un selector en la UI no satisface el requisito.

## 2. Matriz de adopción de requisitos

| ID maestro | Contrato común adoptado | Restricción/aceptación Lite | Estado Lite |
|---|---|---|---|
| INV-001/002 | Un Core y contratos compartidos; diferencias por Edition Profile/capabilities/topología. | Sin runtime, SDK ni renderer alternativo. | DOC / runtime BLOQUEADO |
| INV-003 | Cuore multi-tenant; Lite single-tenant por instalación. | Rechazar segundo Tenant por cualquier canal. | DOC / implementación BLOQUEADA |
| INV-004 | Location subordinada a Tenant. | Varias Locations dentro del Tenant único. | DOC / implementación BLOQUEADA |
| INV-005 / IDN-008 | Super Organization y Platform Identity fuera de Tenant cliente. | Sin Super Organization, PlatformMembership o Platform Context global en Lite. | DOC / implementación BLOQUEADA |
| IDN-001 | Global Account/credenciales separados de Party. | Cuenta global puede tener memberships permitidas; no duplicar identidad por Tenant. | DOC / implementación BLOQUEADA |
| IDN-002 | Bee Identity posee Parties; Bee Relationships posee relaciones tipadas. | No duplicar Parties/relaciones en Organization o módulos consumidores. | DOC / implementación BLOQUEADA |
| IDN-003 | Membership tenant-scoped separada de PlatformMembership. | Membership válida solo para el Tenant de la instalación. | DOC / implementación BLOQUEADA |
| IDN-004 | Session Authority centraliza sesiones, MFA, federación, refresh y revocación. | Mismas garantías que Cuore; sin sesión local paralela. | DOC / implementación BLOQUEADA |
| IDN-005 | Execution Context separa Global Account, Platform, Tenant, Location y Service. | Tenant/Location efectivos se resuelven en servidor y se autorizan. | DOC / implementación BLOQUEADA |
| IDN-006 | Bootstrap Lite provisiona un Tenant único. | Provisionamiento idempotente; concurrencia/takeover protegidos; segundo Tenant rechazado. | DOC / implementación BLOQUEADA |
| IDN-007 | Tenant Lifecycle compartido. | El runtime conserva semántica común aunque el Edition Profile limite cardinalidad. | DOC / implementación BLOQUEADA |
| IDN-009 | Migración V1 conserva identidades, memberships y relaciones. | Mapping, reconciliación, rollback y no colisiones antes de migrar datos. | DOC / implementación BLOQUEADA |
| IDN-010..012 | Reconciliar tenant default residual y separar CustomerCompany/Tenant/Location; conservar historial de reasignación. | No promover/eliminar automáticamente el tenant `default`; Location no se convierte en Tenant. | DOC / implementación BLOQUEADA |
| SEC-002 | Tenant Authorization y Platform Authorization separados. | Lite no emite Platform Context por rol, campo o endpoint local. | DOC / implementación BLOQUEADA |
| PERF-001..011 | Public Resolution Context, proyección pública y caché versionada. | Resolver el único Tenant desde registro local; sin discovery multi-tenant ni fan-out. Super Empresa usa registry de plataforma separado. | DOC / implementación BLOQUEADA |

## 3. Bootstrap seguro y recuperable

El bootstrap inicial debe ser una operación de servidor idempotente, protegida frente a repetición, concurrencia y takeover. La transacción lógica provisiona el Tenant único, Customer Organization vinculada, owner inicial, identidad/membership y readiness mediante contratos de sus owners. No debe crear Super Organization ni un Tenant temporal para la cuenta de plataforma.

Los flujos de invitación, aceptación, recuperación de cuenta, login, refresh rotation, logout, suspensión y revocación mantienen los mismos contratos de Cuore. Las credenciales iniciales no se registran en logs. Los procesos que atraviesan owners deben ser durables, idempotentes, recuperables y auditables; no se presupone atomicidad distribuida por compartir una instalación.

## 4. Resolución de contexto y páginas públicas

El contexto privado se construye en servidor y no acepta como autoridad un `tenantId`, `organizationId`, rol, Edition Profile o privilegio enviado por el cliente. La Location activa también requiere membership/relación válida y autorización del owner.

El camino público es diferente:
1. Normalizar y validar el hostname desde un ingress confiable.
2. Resolver el dominio/publicación mediante lookup dedicado y acotado.
3. Obtener una proyección pública publicada y versionada.
4. Servir HTML/assets cacheables sin consultar Membership, ACL, entitlements o módulos privados innecesarios.
5. En Lite, resolver siempre el único Tenant provisionado; el dominio elige publicación, no Tenant.
6. La página pública Super Empresa usa el Public Site Registry de plataforma, nunca un Tenant ficticio.

Toda acción privada sale del fast path público y pasa por Auth, Execution Context, Policy, Entitlement cuando corresponda, ACL y autorización final del owner.

## 5. Reconciliación V1 obligatoria

La migración debe seguir las decisiones de la auditoría normativa V2:
- El registro residual `default` no se borra ni se promueve automáticamente.
- CustomerCompany, Tenant y Location no se fusionan.
- La reasignación de Location conserva actor, origen, destino, fecha y motivo.
- Global Account/Account Identity Link se mantiene separado de Party y del Tenant Business-Identity Bridge.
- Federated identity es global; Membership es tenant-scoped; no se auto-vincula por email.
- Opaque Reference resuelve un identificador, pero nunca autoriza.
- Session Authority aplica expiración absoluta y deslizante; suspensión y revocación son operaciones distintas.
- Firma JWT, codec de referencias opacas y cifrado de secretos usan propósitos/claves separados.
- SecretManager y workflows cross-owner siguen los contratos compartidos.

Fuente detallada: [Reconciliación V1 de identidad, persistencia, repositorios y secretos](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/v1-identity-persistence-security-reconciliation.md).

## 6. Gaps y decisiones pendientes

- Fuente normativa del Core compartido identificada: `alexandre-aparicio/bee-cuore`, rama `v2`, HEAD `8775d56a8baa554e1a2dc44d5c365f1eba9147cd`. El artefacto versionado/distribuible y el mecanismo de consumo por Lite siguen sin definirse.
- Owner físico y contratos definitivos de Customer Organization, Tenant, Location y sus bridges: requieren reconciliación de fuentes/código antes de implementar.
- Política de unicidad global vs tenant para colecciones mixtas e índices: ADR pendiente.
- Política completa de suspensión de Tenant sobre sesiones, streams, workers y dispositivos: ADR/evidencia pendiente.
- KMS/SecretManager, rotación y recuperación de claves: ADR pendiente.
- Backend L1/L2/edge, SLA de invalidación y SLO públicos: fijar tras inventario y medición real; no inventar cifras.
- Mapping físico V1, conflictos, rollback y reconciliación: pendiente antes de cualquier migración.

## 7. Gates de aceptación

- [x] Adoptar documentalmente la cardinalidad de Lite y la separación Platform/Tenant/Location.
- [x] Adoptar documentalmente los contratos maestros IDN/SEC/PERF.
- [x] Identificar la fuente normativa del Core compartido (`bee-cuore/v2`, commit `8775d56a8baa554e1a2dc44d5c365f1eba9147cd`).
- [ ] Definir y materializar el artefacto versionado/distribuible del Core compartido y su consumo por Lite.
- [ ] Verificar implementación de bootstrap idempotente y rechazo de segundo Tenant en todos los canales.
- [ ] Verificar Execution Context y autorización owner-side.
- [ ] Verificar cuentas, Parties, Relationships, Memberships, sesiones, MFA y federación.
- [ ] Reconciliar y probar mapping V1 con rollback.
- [ ] Auditar resolución pública, proyección, caché e invalidación sin fan-out.
- [ ] Build, pruebas, seguridad, medición, despliegue y recuperación conjunta; solo con autorización expresa.

No se ejecutaron tests, builds, Actions, workflows, migraciones ni despliegues. La documentación adoptada no acredita implementación ni paridad runtime Lite.


## 7. Primer incremento de implementación compartida (15-12-2026)

La rama normativa `bee-cuore/v2` contiene ahora el primer contrato ejecutable de Edition Profile:

- Fuente: `src/core/edition/edition-profile.ts`.
- Perfiles estructurales `cuore` y `lite`, resueltos por el servidor desde `BEE_EDITION`.
- Lite declara máximo un Tenant operativo, múltiples Locations por Tenant, sin Platform Identity ni Super Organization y resolución pública single-tenant.
- Guard reutilizable `assertTenantCapacity` para que Tenant Authority rechace una segunda alta en Lite.
- Guard `assertPlatformProvisioningAllowed` para impedir provisionar identidad de plataforma en Lite.
- Endpoint informativo `GET /runtime/edition-profile` expone el perfil efectivo sin aceptar overrides del cliente.

**Límite del incremento:** los guards todavía no están conectados a un Tenant Authority ni a un flujo de bootstrap, porque esos owners/servicios aún no existen en el runtime V2. El endpoint permite inspeccionar el perfil, pero no demuestra por sí solo enforcement de tenancy. No se ha creado un Core alternativo ni se ha copiado código al repositorio Lite.

Commit Core: `f744483ed93e5d4870e1ba541e1d1a176a506214` (incluye la publicación del perfil en runtime; el contrato base se añadió inmediatamente antes).

### Siguiente trabajo de implementación

1. Construir Tenant Authority compartido y hacer que toda creación de Tenant pase por `assertTenantCapacity` dentro del límite de escritura.
2. Implementar bootstrap idempotente y protegido contra concurrencia/takeover, con el perfil Lite limitando a un único Tenant.
3. Definir distribución versionada del Core para instalaciones autogestionadas Lite; no usar copia manual ni submódulo privado como supuesto de distribución pública.
4. Integrar el deployment Lite contra ese artefacto compartido, manteniendo iguales contratos y motores.
5. Añadir comprobaciones automatizadas como código, pero no ejecutarlas sin autorización expresa.


## 8. Segundo incremento — Tenant Authority compartido

La rama normativa `bee-cuore/v2` ya incorpora `src/core/tenancy/tenant-authority.ts`, integrado con el Edition Profile:

- El Tenant Authority recibe el perfil resuelto por el servidor y un Installation ID confiable; no acepta que el cliente elija edición.
- Lite reserva la creación inicial al comando interno `installation-bootstrap`.
- MongoDB aplica un índice único por Installation ID para registros de edición Lite, de modo que dos altas concurrentes no pueden persistir dos Tenants.
- El registro nace como `provisioning`; no se considera activo antes de completar los owners y el bootstrap.
- El Core inicializa los índices al arrancar.

Esto inicia la implementación de la autoridad, pero **no completa todavía el bootstrap**: faltan Auth/Execution Context, Customer Organization Authority, Membership Authority, protección de takeover, workflow durable y activación final. No hay todavía API de creación expuesta. El repo Lite sigue siendo la superficie documental/distribución pendiente; no se ha creado un segundo runtime.


## 9. Tercer incremento — identidad persistida de instalación

La rama normativa `bee-cuore/v2` incorpora ahora `src/core/installation/installation-authority.ts`:

- Crea una identidad de instalación UUID en servidor y la persiste en `core_installations`.
- Utiliza un documento canónico `_id=primary` y un índice único para `installationId`.
- El upsert es idempotente ante arranques concurrentes; las instancias convergen en la identidad persistida.
- `BEE_INSTALLATION_ID` es opcional. Si se configura, se comprueba contra el valor persistido y el arranque falla si no coincide; no se reasigna la instalación silenciosamente.
- Se elimina la derivación de Installation ID desde el nombre de la base MongoDB.
- El startup resuelve Installation Authority antes de inicializar Tenant Authority.

Este incremento mejora la estabilidad de la frontera de instalación, pero no completa el bootstrap de Lite. Siguen pendientes Owner inicial, Account/Party/Relationship, Customer Organization Authority, bootstrap completo, protección anti-takeover, saga durable y transición del Tenant de `provisioning` a `active`. Membership, Session Authority y Execution Context ya tienen una primera implementación compartida, pero sus capacidades siguen incompletas según el incremento 10.

**Estado:** identidad de instalación implementada estáticamente en el Core compartido; adopción documental Lite actualizada. Sin build, tests, Actions, migraciones ni despliegue. El repositorio Lite sigue sin runtime ejecutable propio; la integración se realizará mediante distribución versionada del Core compartido.


## 10. Cuarto incremento — Execution Context, Membership y Sessions

**Corte de referencia:** 15-12-2026. **Fuente:** `alexandre-aparicio/bee-cuore`, rama `v2`, HEAD `8775d56a8baa554e1a2dc44d5c365f1eba9147cd`.

El Core compartido añade tres autoridades/contratos iniciales que aplican a ambas ediciones:

- `src/core/execution/execution-context.ts`: contrato de contexto con principal human/service/system, instalación, scope platform/tenant, Tenant, Location, correlation ID y fecha de emisión. La factoría valida coherencia estructural; no autentica ni autoriza por sí misma.
- `src/core/membership/membership-authority.ts`: lectura owner-side de memberships tenant-scoped y resolución de membership activa del principal humano usando el Tenant del contexto. Mantiene separado el vínculo Party ↔ Business Organization.
- `src/core/session/session-authority.ts`: emite tokens opacos aleatorios, persiste su hash, valida expiración y revocación y resuelve Execution Context desde la sesión almacenada. Para sesiones humanas tenant-scoped exige membership activa.

`src/index.ts` inicializa los índices de Membership y Sessions en el Core compartido. No se ha copiado esta lógica a `bee-cuore-lite`.

**Límites de seguridad y paridad que siguen abiertos:**

- `SessionAuthority.issue()` es accesible públicamente desde la instancia; aún falta restringir su invocación a un adaptador autenticador confiable. No existe aquí autenticación de credenciales, OAuth, MFA ni federación.
- `createExecutionContext()` sigue siendo una factoría exportada; el control de acceso a su construcción debe cerrarse en la integración de middleware/autoridades.
- Membership solo cubre lectura de membresía activa; faltan invitaciones, aceptación, transiciones, roles efectivos, restrictions, audit/outbox y reconciliación de datos previos.
- La resolución de sesión no implementa refresh rotation ni invalidación completa por suspensión de Tenant/cuenta, ni políticas de sesiones concurrentes.
- No existe todavía bootstrap de primer administrador ni activación durable del Tenant.
- Lite no consume todavía un paquete/runtime compartido; este repositorio continúa siendo documental.

**Estado de adopción:** contratos y primeras implementaciones existen en la fuente compartida V2; su presencia no acredita que Lite los ejecute. No se ejecutaron tests, builds, Actions, workflows, migraciones ni despliegues.


## Corrección normativa — implementación Lite independiente (2026-12-17)

Este documento conserva el inventario histórico, pero quedan sustituidas sus afirmaciones de que Lite no contiene runtime, bootstrap o implementación de identidad. El repositorio Lite mantiene implementación propia e independiente; no consume un Core compartido en runtime.

La implementación inspeccionada contiene bootstrap idempotente del Owner, Tenant Authority, Membership Authority, Account Authority, Credential Authority, Session Authority, rutas de autenticación/membership y Template Runtime SSR. Esto no equivale a declarar cerrada la fase: quedan brechas de seguridad, ciclo de credenciales/sesiones, autorización, superficies funcionales y servicios comunes.

Reglas actuales: un Tenant único que es la única organización conceptual; nombre inicial `tenant`; un Owner; credenciales iniciales `OWNER_EMAIL` + `OWNER_PASSWORD`; sin Organization/CustomerCompany separada ni Platform Identity/Control Plane. Location sigue pendiente de aprobación.

El backlog vigente, con criterios de aceptación y estado por punto, es [FIX Lite — cierre de paridad](fix-lite-parity.md). Sus estados prevalecen sobre los estados históricos de esta fase.
