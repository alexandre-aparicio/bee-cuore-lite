# Fase 2 — adopción Lite de bootstrap, identidad y tenancy

- Autoridad normativa: Bee Cuore `v2`.
- Repositorio de adopción: `bee-cuore-lite`, rama `main`.
- Estado: inventario de decisiones y auditorías históricas; el estado ejecutable actual se rige por el [TODO maestro de Fase 2](lite-cuore-parity/phase-2-master-checklist.md).
- Referencia de adopción: Bee Cuore V2, rama v2; implementación Lite independiente en main.
- Las referencias a core compartido, entidad Organization de Lite y ausencia de runtime están supersedidas por las decisiones normativas vigentes y por [FIX Lite](fix-lite-parity.md).
- Regla: no copiar ni bifurcar el Core de Cuore; replicar independientemente los contratos y comportamientos aceptados.

## 1. Perfil Lite no negociable

Una instalación Lite tiene exactamente un Tenant operativo, que es su única organización conceptual. No existe entidad Customer Organization/Organization separada. Locations serían subordinadas al Tenant, pero su modelo físico sigue pendiente de aprobación. Super Organization y Platform Identity no existen en Lite.

La restricción single-tenant se aplica en el servidor y en todos los canales: API, comandos, importación, eventos, jobs, MCP, provisioning y herramientas administrativas. Ocultar un selector en la UI no satisface el requisito.

## 2. Matriz de adopción de requisitos

| ID maestro | Contrato común adoptado | Restricción/aceptación Lite | Estado Lite |
|---|---|---|---|
| INV-001/002 | Contratos comunes y runtimes independientes; diferencias por Edition Profile/capabilities/topología. | Lite mantiene su runtime, SDK y renderer propios, alineados por contrato. | DECISIÓN VIGENTE |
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

El bootstrap inicial debe ser una operación de servidor idempotente, protegida frente a repetición, concurrencia y takeover. La operación de bootstrap de Lite provisiona el Tenant único (sin entidad Organization separada), Owner inicial, cuenta/credencial local, membership y readiness mediante authorities propias. No debe crear Super Organization ni un Tenant temporal para la cuenta de plataforma.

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
- Lite no incorpora CustomerCompany. Tenant es la única organización conceptual; Location física no se implementa hasta aprobar su contrato.
- La reasignación de Location conserva actor, origen, destino, fecha y motivo.
- Global Account/Account Identity Link se mantiene separado de Party y del Tenant Business-Identity Bridge.
- Federated identity es global; Membership es tenant-scoped; no se auto-vincula por email.
- Opaque Reference resuelve un identificador, pero nunca autoriza.
- Session Authority aplica expiración absoluta y deslizante; suspensión y revocación son operaciones distintas.
- Firma JWT, codec de referencias opacas y cifrado de secretos usan propósitos/claves separados.
- SecretManager y workflows cross-owner siguen los contratos compartidos.

Fuente detallada: [Reconciliación V1 de identidad, persistencia, repositorios y secretos](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/v1-identity-persistence-security-reconciliation.md).

## 6. Gaps y decisiones pendientes

- Cuore V2 es la referencia normativa de contratos. No existe un Core compartido ni artefacto que Lite consuma en runtime.
- La entidad Organization separada no existe en Lite. Tenant es su única organización conceptual; Location física sigue pendiente de aprobación.
- Política de unicidad global vs tenant para colecciones mixtas e índices: ADR pendiente.
- Política completa de suspensión de Tenant sobre sesiones, streams, workers y dispositivos: ADR/evidencia pendiente.
- KMS/SecretManager, rotación y recuperación de claves: ADR pendiente.
- Backend L1/L2/edge, SLA de invalidación y SLO públicos: fijar tras inventario y medición real; no inventar cifras.
- Mapping físico V1, conflictos, rollback y reconciliación: pendiente antes de cualquier migración.

## 7. Gates de aceptación

- [x] Adoptar documentalmente la cardinalidad de Lite y la separación Platform/Tenant/Location.
- [x] Adoptar documentalmente los contratos maestros IDN/SEC/PERF.
- [x] Identificar Bee Cuore V2 como referencia de contratos.
- [x] Ratificar runtimes y repositorios independientes.
- [ ] Completar paridad funcional conforme a `fix-lite-parity.md`.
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
- Lite declara exactamente un Tenant operativo, sin Organization separada ni Platform Identity/Super Organization. Locations físicas y publicación pública administrable siguen pendientes.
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

Este párrafo es un registro histórico de una etapa anterior. El código Lite actual sí contiene bootstrap, Execution Context, Account/Credential/Session/Membership Authorities y runtime propio. El estado vigente está en `fix-lite-parity.md`.


## 9. Tercer incremento — identidad persistida de instalación

La rama normativa `bee-cuore/v2` incorpora ahora `src/core/installation/installation-authority.ts`:

- Crea una identidad de instalación UUID en servidor y la persiste en `core_installations`.
- Utiliza un documento canónico `_id=primary` y un índice único para `installationId`.
- El upsert es idempotente ante arranques concurrentes; las instancias convergen en la identidad persistida.
- `BEE_INSTALLATION_ID` es opcional. Si se configura, se comprueba contra el valor persistido y el arranque falla si no coincide; no se reasigna la instalación silenciosamente.
- Se elimina la derivación de Installation ID desde el nombre de la base MongoDB.
- El startup resuelve Installation Authority antes de inicializar Tenant Authority.

Registro histórico supersedido: Lite ya contiene Owner inicial, cuenta local, membership, sesiones y bootstrap idempotente. Party/Relationships, Query/MCP/Module Runtime, Outbox y otras capacidades siguen pendientes según `fix-lite-parity.md`.

**Estado histórico supersedido:** Lite mantiene runtime ejecutable propio e independiente. No consume una distribución del Core de Cuore. No se han ejecutado builds/tests/Actions ni despliegues.


## 10. Cuarto incremento — Execution Context, Membership y Sessions

**Corte de referencia:** 15-12-2026. **Fuente:** `alexandre-aparicio/bee-cuore`, rama `v2`, HEAD `8775d56a8baa554e1a2dc44d5c365f1eba9147cd`.

La implementación autónoma de Lite añadió authorities locales equivalentes por contrato a las de Cuore:

- `src/core/execution/execution-context.ts`: contrato de contexto con principal human/service/system, instalación, scope platform/tenant, Tenant, Location, correlation ID y fecha de emisión. La factoría valida coherencia estructural; no autentica ni autoriza por sí misma.
- `src/core/membership/membership-authority.ts`: lectura owner-side de memberships tenant-scoped y resolución de membership activa del principal humano usando el Tenant del contexto. Mantiene separado el vínculo Party ↔ Business Organization.
- `src/core/session/session-authority.ts`: emite tokens opacos aleatorios, persiste su hash, valida expiración y revocación y resuelve Execution Context desde la sesión almacenada. Para sesiones humanas tenant-scoped exige membership activa.

`src/index.ts` de Lite inicializa sus propios índices de Membership, Sessions y autoridades de instalación. No existe dependencia runtime del repositorio Cuore.

**Límites de seguridad y paridad que siguen abiertos:**

- `SessionAuthority.issue()` es accesible públicamente desde la instancia; aún falta restringir su invocación a un adaptador autenticador confiable. No existe aquí autenticación de credenciales, OAuth, MFA ni federación.
- `createExecutionContext()` sigue siendo una factoría exportada; el control de acceso a su construcción debe cerrarse en la integración de middleware/autoridades.
- Membership solo cubre lectura de membresía activa; faltan invitaciones, aceptación, transiciones, roles efectivos, restrictions, audit/outbox y reconciliación de datos previos.
- La resolución de sesión no implementa refresh rotation ni invalidación completa por suspensión de Tenant/cuenta, ni políticas de sesiones concurrentes.
- No existe todavía bootstrap de primer administrador ni activación durable del Tenant.
- Lite no consume ningún paquete/runtime de Cuore; mantiene su runtime independiente implementado en este repositorio.

**Estado de adopción:** contratos y primeras implementaciones existen en la fuente compartida V2; su presencia no acredita que Lite los ejecute. No se ejecutaron tests, builds, Actions, workflows, migraciones ni despliegues.


## Corrección normativa — implementación Lite independiente (2026-12-17)

Este documento conserva el inventario histórico, pero quedan sustituidas sus afirmaciones de que Lite no contiene runtime, bootstrap o implementación de identidad. El repositorio Lite mantiene implementación propia e independiente; no consume un Core compartido en runtime.

La implementación inspeccionada contiene bootstrap idempotente del Owner, Tenant Authority, Membership Authority, Account Authority, Credential Authority, Session Authority, rutas de autenticación/membership y Template Runtime SSR. Esto no equivale a declarar cerrada la fase: quedan brechas de seguridad, ciclo de credenciales/sesiones, autorización, superficies funcionales y servicios comunes.

Reglas actuales: un Tenant único que es la única organización conceptual; nombre inicial `tenant`; un Owner; credenciales iniciales `OWNER_EMAIL` + `OWNER_PASSWORD`; sin Organization/CustomerCompany separada ni Platform Identity/Control Plane. Location sigue pendiente de aprobación.

El backlog vigente, con criterios de aceptación y estado por punto, es [FIX Lite — cierre de paridad](fix-lite-parity.md). Sus estados prevalecen sobre los estados históricos de esta fase.
