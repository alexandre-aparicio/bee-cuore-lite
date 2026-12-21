# Fase 2 — TODO maestro de Bootstrap, identidad y tenancy
> **Documento operativo obligatorio para Bee Cuore V2 y Bee Cuore Lite.** Consultar este fichero antes de iniciar, continuar, auditar o cerrar cualquier trabajo de Fase 2. La implementación se audita por separado en cada repositorio. La paridad se demuestra por contratos, invariantes y comportamiento equivalentes; no por compartir código ni por copiar un runtime.
>
> **Estados de implementación**
> - **HECHO**: código propio del repositorio, integrado y conectado estáticamente.
> - **PARCIAL**: hay código conectado, pero falta parte del flujo, contrato, cobertura o integración.
> - **NO HECHO**: no se encontró implementación funcional conectada.
> - **NO VERIFICADO**: existe implementación, pero requiere build, tests, HTTP, navegador o despliegue para acreditarla.
> - **BLOQUEADO**: no avanzar hasta recibir la aprobación explícita indicada.
> - **NO APLICA**: diferencia de edición aprobada.
>
> **Estados de documentación:** HECHO / PARCIAL / NO HECHO. La documentación nunca sustituye al código. Una casilla HECHO estáticamente no significa que el comportamiento esté probado en ejecución.

- Rama de referencia Cuore: alexandre-aparicio/bee-cuore, v2.
- Rama de referencia Lite: alexandre-aparicio/bee-cuore-lite, main.
- Baseline histórica de Fase 2: Cuore V2 6b8aeb61836436f0e91bd679ef5c6d492f5f2b24; Lite 4db45b1cfb8f68dd1b170189d29a3770f7d7952d. Auditoría de alineación 21-12-2026 (última lectura): Cuore V2 18c6e8753d7c55ddea6166756047f1d914a3b0e1; Lite main 713ec992afb7ca081265616c67de1e6233f21ef5.
- Alcance: Fase 2 — identidad persistida de instalación, Edition Profile, bootstrap, cuentas, credenciales, sesiones, memberships, tenancy, contexto de ejecución y resolución pública asociada.
- Fase normativa: phase-2-bootstrap-identity-tenancy.md en Cuore V2; phase-2-bootstrap-identity-tenancy-adoption.md en Lite.
- Regla de desarrollo: dos repositorios y dos implementaciones independientes. Se comparten criterios y contratos, no el core físico ni el runtime.
- No ejecutar builds, tests, typechecks, GitHub Actions/workflows, instalaciones, migraciones ni despliegues sin autorización expresa.


## 0. Decisiones vinculantes y límites de alcance

1. **Cuore V2 es multiorganización/multitenant.** Una CustomerCompany puede tener varios Tenants aislados. Cada Tenant tiene su propio Owner. Super Organization y Platform Identity pertenecen al Control Plane y nunca son un Tenant cliente.
2. **Lite es standalone y monoinquilino.** Existe exactamente un Tenant por instalación; ese Tenant es la única organización conceptual. No crear una entidad Organization/CustomerCompany separada ni Owners por Location.
3. **Bootstrap Lite:** Tenant inicial con nombre exacto tenant, editable después; un Owner inicial activado con correo y contraseña. No hay Platform Identity, PlatformMembership, Super Organization ni Control Plane de Cuore.
4. **Locations:** el modelo físico, las autoridades, las transferencias y los Owners por Location están BLOQUEADOS hasta aprobación explícita. No crear ni migrar ese modelo por inferencia.
5. **V1 permanece intacta.** V2 es una instalación independiente con MongoDB, volúmenes e identidad propios. No migrar datos V1 a V2 como parte de esta fase. El mapping histórico solo puede documentar riesgos; no autoriza migración.
6. El cliente nunca impone tenantId, organizationId, roles, Edition Profile, permisos ni privilegios. El servidor resuelve identidad, sesión, contexto y Tenant efectivo.
7. Account, Credential, Party, Relationship, Membership, Tenant, CustomerCompany y Platform Identity tienen ownership separado. No consultar colecciones privadas de otro owner.
8. No contar tipos huérfanos, documentos, mocks, código no conectado o comportamiento existente solo en la otra edición como implementación.


## 1. GOV — Gobierno, decisiones vinculantes y paridad

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| GOV-01 | Mantener este TODO maestro enlazado desde los documentos de Fase 2 de ambos repositorios. | HECHO | HECHO | HECHO | HECHO | Enlazado desde la especificación normativa Cuore, la adopción Lite, los índices de paridad y los README de ambos repositorios. |
| GOV-02 | Actualizar estados y evidencia junto al cambio que implemente/cierre código. | HECHO como regla | HECHO como regla | HECHO | HECHO | Regla operativa mantenida; las evidencias GOV se registran en esta actualización. No cerrar retrospectivamente sin inspección del HEAD real. |
| GOV-03 | Mantener dos implementaciones independientes con contratos y aceptación equivalentes. | HECHO estáticamente | HECHO estáticamente | HECHO | HECHO | Independencia acreditada en los manifiestos y árboles de imports: `@bee/core` y `@bee/cuore-lite` son paquetes separados; Lite no declara ni importa `@bee/core`; cada repositorio mantiene sus propias authorities. La matriz normativa fija los contratos y criterios de aceptación comunes y las diferencias autorizadas. La equivalencia de comportamiento se verifica requisito a requisito en EDT–CTX y VER-08; no se presume por nombres o estructura. |
| GOV-04 | Reconciliar documentos históricos que aún hablan de Core compartido, Organization Lite o migración V1. | NO APLICA | NO APLICA | HECHO | HECHO | Reconciliados los documentos normativos y sus antecedentes directos: ADR shared-core marcado histórico/supersedido; Lite sin Organization separada; un Tenant por instalación; Location física bloqueada; migración V1 solo futura y no autorizada. Corregidas las afirmaciones residuales de multi-Location Lite en `v1-persistence-ownership-and-migration-decisions.md` y `requirements-traceability-adoption.md`. Los inventarios V1 conservan su condición de evidencia histórica, no normativa. |
| GOV-05 | Mantener una matriz de paridad con diferencias intencionales y brechas reales. | HECHO | HECHO | HECHO | HECHO | Creada `phase-2-parity-matrix.md` en ambos repositorios con el mismo contenido: topología, ownership, contratos comunes, diferencias aprobadas y evidencias enlazadas al TODO. |
| GOV-06 | Respetar la decisión de no migrar datos V1 y conservar V1 intacta. | NO APLICA | NO APLICA | HECHO | HECHO | La especificación/adopción de Fase 2 y los encabezados normativos de estrategia V1→V2, ownership/persistencia y modelo físico excluyen importar, copiar, transformar, reasignar o migrar datos de producción. Las referencias V1 restantes son auditorías/inventarios históricos o propuestas prospectivas; ninguna autoriza ejecución en Fase 2. Cualquier migración futura requiere fase, aprobación, plan de rollback y gates independientes. |
| GOV-07 | No implementar Location sin aprobación explícita del modelo físico. | BLOQUEADO | BLOQUEADO | HECHO | HECHO | La matriz y ambas especificaciones mantienen bloqueados modelo físico, authorities, APIs, UI, memberships y transferencias. No se ha creado el modelo físico, colección, authority, API, UI, membership ni transferencia de Location; campos opcionales reservados no autorizan su uso. |

## 2. EDT — Edition Profile

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| EDT-01 | Edition Profile estructural resuelto por configuración del servidor, no por el cliente. | HECHO | HECHO | HECHO | HECHO | `loadRuntimeConfig(process.env)` valida la edición de despliegue; `src/index.ts` resuelve el perfil una vez al arrancar y lo inyecta en authorities. El perfil es inmutable; Lite rechaza `BEE_EDITION` distinto de `lite`. La política Location queda explícitamente bloqueada, no habilitada. Evidencia estática; no se ha ejecutado runtime. |
| EDT-02 | Edition Profile no concede permisos ni entitlements comerciales. | HECHO | HECHO | HECHO | HECHO | Contrato limitado a schemaVersion, id, cardinalidad/bootstrap de Tenant, política Location bloqueada, presencia de Platform Identity/Super Organization y estrategia de resolución pública. No contiene roles, permisos, capabilities, licencias ni entitlements; estos quedan fuera del perfil. |

## 3. INS — Identidad de instalación y Bootstrap

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| INS-01 | Installation Authority genera y persiste una identidad estable por instalación. | HECHO | HECHO | HECHO | HECHO | src/core/installation/installation-authority.ts; documento canónico de instalación en Mongo. |
| INS-02 | Configuración explícita de Installation ID funciona como aserción, nunca como identidad libre del cliente. | HECHO | HECHO | HECHO | HECHO | Comparar configuración con identidad persistida y fallar ante discrepancia. |
| INS-03 | Bootstrap Coordinator durable con lease, fencing token, checkpoints y recuperación de operación. | HECHO estáticamente | HECHO estáticamente | HECHO | HECHO | Cuore y Lite tienen coordinadores locales independientes con lease, fencing token, subject fingerprint, checkpoints, renovación y recuperación. Cuore conecta el coordinador al bootstrap Platform; Lite al bootstrap Owner. Verificación dinámica pendiente. |
| INS-04 | Bootstrap Lite crea Tenant tenant, Account Owner, credencial, Membership Owner y activa Tenant en orden idempotente. | NO APLICA | HECHO estáticamente | NO APLICA | HECHO | `lite-owner-bootstrap.ts` conectado en `src/index.ts`; pasos idempotentes con checkpoints y comprobación de Tenant único, Owner activo y credencial. Documentado en `phase-2-bootstrap-identity-tenancy-adoption.md`. Sin ejecución dinámica. |
| INS-05 | Bootstrap Cuore de plataforma crea Super Organization y primer Super Admin sin crear Tenant cliente ficticio. | HECHO estáticamente | NO APLICA | HECHO | HECHO como diferencia | `/auth/platform/bootstrap` usa `BootstrapCoordinator`: Account, Credential, Super Organization y Super Admin tienen checkpoints; cada paso renueva el lease y la finalización exige todos los pasos. No crea Tenant cliente. Verificación dinámica pendiente. |
| INS-06 | Provisionamiento Cuore de CustomerCompany → uno o varios Tenants → Owner por Tenant. | HECHO estáticamente | NO APLICA | HECHO | HECHO como diferencia | El Control Plane mantiene ledger durable con idempotency key, hash de request, execution token cercado, takeover de lease, checkpoints/renovación por Company, Tenant, Account/Credential, Membership y activación. Los pasos de dominio se reejecutan idempotentemente al recuperar. Verificación dinámica pendiente. |
| INS-07 | Lite rechaza un segundo Tenant en todos los caminos de escritura, no solo en UI. | NO APLICA | HECHO | HECHO como diferencia | HECHO | Edition Profile, Tenant Authority e índice único parcial por installationId; auditar todos los canales futuros. |
| INS-08 | Readiness distingue bootstrap incompleto, recuperación requerida y Tenant/Owner activos. | HECHO estáticamente | HECHO estáticamente | HECHO | HECHO | Cuore informa estado del coordinador, pasos, lease, Super Admin y Super Organization; Lite informa estado del coordinador, pasos, lease, Tenant único activo, Owner y credencial. Ambos distinguen recuperación/incompleto. Verificación HTTP/operativa pendiente. |
| INS-09 | Ninguna credencial inicial, password o token aparece en logs, errores o telemetría. | NO VERIFICADO | NO VERIFICADO | HECHO | HECHO | Los contratos y guías de bootstrap prohíben registrar credenciales/tokens; la comprobación exhaustiva de logs, errores, traces y telemetría requiere ejecución dinámica autorizada. No se declara acreditada por inspección parcial. |

## 4. ACC — Account Authority y ciclo de vida de cuentas

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| ACC-01 | Account Authority posee el perfil y estado de cuenta; Credential Authority posee secretos de autenticación. | HECHO | HECHO | HECHO | HECHO | Cuore `global_accounts` (estado enabled/disabled); Lite `lite_accounts` (estado active/disabled). Credential Authority mantiene colecciones separadas; sin secretos en Account. |
| ACC-02 | Unicidad y normalización de email/login con índices de owner. | HECHO estáticamente | HECHO estáticamente | HECHO | HECHO | Ambos normalizan trim + lowercase y aplican índice Mongo único sobre `emailNormalized`; Lite resuelve la carrera de bootstrap con relectura tras duplicate key. Concurrencia real NO VERIFICADA. |
| ACC-03 | Password hashing versionado, salt aleatoria, comparación constante y parámetros explícitos. | HECHO estáticamente | HECHO estáticamente | HECHO | HECHO | Ambos usan Credential Authority propia, scrypt v1, salt aleatoria de 16 bytes, parámetros N=32768/r=8/p=1, comparación `timingSafeEqual` y ruta dummy para cuenta inexistente. No comparten implementación ni almacén. |
| ACC-04 | Deshabilitar una cuenta invalida sesiones y evita nuevas emisiones. | HECHO estáticamente | HECHO estáticamente | HECHO | HECHO | `AccountAuthority.setStatus(..., "disabled")` exige callback conectado desde `SessionAuthority`, persiste disabled y revoca todas las sesiones humanas del principal. `issue` comprueba cuenta antes y después de insertar para cerrar la carrera; `resolve` vuelve a comprobar estado. Reactivar no restaura sesiones. Prueba operativa de concurrencia pendiente. |

## 5. CRED — Credenciales y contraseñas

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| CRED-01 | Cambio autenticado de contraseña con verificación de contraseña actual y revocación de sesiones. | HECHO estáticamente | HECHO estáticamente | HECHO | HECHO | Ambas ediciones exponen POST /auth/password; validan sesión humana, contraseña actual, política 12–1024, compare-and-set y revocación de todas las sesiones. Cuore añade el endpoint; Lite conserva el suyo y registra updatedAt. Sin verificación HTTP/concurrencia. |
| CRED-02 | Recuperación de contraseña/Owner con token de un solo uso, hash, caducidad, límites y auditoría. | PARCIAL | PARCIAL | HECHO | HECHO | Credential Authority genera token aleatorio de 256 bits, persiste solo SHA-256, expira en 30 min, limita atómicamente a 3/account/bucket horario UTC, consume atómicamente una vez y audita solicitud/finalización. Falta adaptador de entrega de correo, endpoints anti-enumeración/confirmación y revocación de sesiones tras reset; no exponer token en API. |

## 6. AUTH — Autenticación, login y protección contra abuso

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| AUTH-01 | Login local crea sesión solo tras validar cuenta, credencial, Tenant y Membership. | HECHO | HECHO | PARCIAL | PARCIAL | Rutas /auth/login en ambas ediciones; validar diferencias de rate limit, cookie, proxy y errores. |
| AUTH-02 | Rate limiting de login y operaciones sensibles, con IP de cliente obtenida de proxy confiable. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Lite tiene LoginRateLimitAuthority; Cuore usa estado de fallos en memoria en la ruta observada. Falta política de proxy y garantías multi-instancia. |

## 7. IDN — Bee Identity y federación de identidades

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| IDN-03 | Federación OAuth/OIDC y linking/unlinking seguro de identidades externas. | NO HECHO | NO HECHO | PARCIAL | PARCIAL | No se encontró autoridad/lifecycle completo en el árbol Fase 2; no auto-vincular por email. |
| IDN-01 | Bee Identity posee Parties y atributos personales/empresariales, separado de Account. | NO HECHO | NO HECHO | PARCIAL | PARCIAL | Account no equivale a Party; evitar duplicar personas/empresas en Accounts o módulos. |
| IDN-02 | Bee Relationships posee relaciones tipadas y temporales entre Parties. | NO HECHO | NO HECHO | PARCIAL | PARCIAL | No se encontró owner/runtime de Relationships implementado en estos repositorios. |

## 8. SES — Session Authority y ciclo de vida de sesiones

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| SES-01 | Tokens opacos aleatorios; persistir hash, nunca bearer token en claro. | HECHO | HECHO | HECHO | HECHO | Session Authority usa token aleatorio y SHA-256. |
| SES-02 | Expiración absoluta comprobada en cada resolución y limpieza TTL no autoritativa. | HECHO | HECHO | PARCIAL | PARCIAL | expiresAt se consulta en resolución; TTL solo limpia eventualmente. |
| SES-03 | Resolver sesión a Execution Context usando instalación, scope y Tenant persistidos en servidor. | HECHO | HECHO | HECHO | HECHO | Session Authority construye el contexto desde el registro persistido, no desde el body. |
| SES-04 | Revocar por sesión, principal y Tenant; comprobar efecto inmediato. | HECHO estáticamente | HECHO estáticamente | PARCIAL | PARCIAL | Hay operaciones de revocación; falta comprobar suspensión/revocación multi-canal y sesiones concurrentes. |
| SES-05 | Refresh rotation atómica, detección de reutilización y revocación de familia. | NO HECHO | NO HECHO | PARCIAL | PARCIAL | No se encontró refresh-token authority/flow completo. No añadir refresh hasta definir almacenamiento y rotación atómicos. |
| SES-06 | Logout elimina cookie y revoca la sesión correcta. | PARCIAL | HECHO estáticamente | PARCIAL | PARCIAL | Revisar semántica Bearer/cookie y logout de todas las sesiones en ambas ediciones. |
| SES-07 | Cookie HttpOnly/Secure/SameSite, origen confiable y CSRF uniforme detrás de proxy. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Existen controles same-origin y cookies seguras; falta contrato común de proxy confiable, host/proto/IP y pruebas negativas. |
| SES-08 | Límites de duración, sesiones simultáneas y política de expiración deslizante. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Hay límites de lifetime; no se acredita política completa de expiración absoluta/deslizante y concurrencia. |
| SES-09 | Suspensión de Tenant/cuenta revoca o bloquea sesiones en HTTP, streams, jobs y dispositivos. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Session Authority cubre resolución HTTP; falta propagación a canales asíncronos/realtime y credenciales derivadas. |

## 9. MEM — Membership y ciclo de vida de miembros

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| MEM-01 | Membership de cuenta a Tenant con unicidad account/user + tenant y estado explícito. | HECHO | HECHO | HECHO | HECHO | Membership Authority e índices únicos en ambos. |
| MEM-02 | Resolver Membership activa desde Execution Context, nunca desde tenantId libre del cliente. | HECHO | HECHO | HECHO | HECHO | resolveCurrent consume contexto tenant-scoped. |
| MEM-03 | Alta, suspensión, reactivación y revocación de Membership con auditoría. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Hay rutas de gestión y estados; completar comandos y auditoría de lifecycle. |
| MEM-04 | Cambio de Tenant activo en Cuore exige Membership y autorización del Tenant destino. | PARCIAL | NO APLICA | PARCIAL | HECHO como diferencia | Lite resuelve su único Tenant; Cuore necesita selector/cambio seguro si hay varias memberships. |
| MEM-05 | Referencias públicas de miembros/cursors son opacas, acotadas y no autorizan por sí mismas. | HECHO estáticamente | HECHO estáticamente | HECHO | HECHO | Referencias efímeras en rutas de miembros; owner vuelve a autorizar. Verificar expiración y scope en ejecución. |

## 10. ROLE — Roles, Owner e invitaciones

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| ROLE-01 | Catálogo de roles, roles custom y restrictions tiene política efectiva por acción. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Existen roles/IDs y restricciones; falta enforcement uniforme y matriz de permisos real (Fase 3 dependiente). |
| ROLE-02 | Owner único por Tenant y protección atómica del último Owner. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Lite tiene índice parcial único y bootstrap Owner; falta ciclo completo de transferencia/último Owner. Cuore permite Owner por Tenant; falta probar invariantes globales. |
| ROLE-03 | Invitación, aceptación, expiración, revocación y reenvío de invitaciones. | NO HECHO | NO HECHO | PARCIAL | PARCIAL | No se encontró flujo completo conectado. |

## 11. TEN — Tenant Authority y ciclo de vida del Tenant

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| TEN-01 | Tenant Authority posee creación, estado, activación y consulta de Tenant. | PARCIAL | PARCIAL | HECHO | HECHO | Autoridades conectadas; lifecycle completo, auditoría y recuperación requieren revisión adicional. |
| TEN-02 | Tenant suspendido/archivado impide nuevas sesiones y operaciones y define reactivación segura. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Estados y checks existen; completar efectos sobre sesiones, recursos, jobs y credenciales. |

## 12. ORG — Topología de organizaciones y límites por edición

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| ORG-01 | CustomerCompany puede tener varios Tenants; cada Tenant tiene Owner propio. | PARCIAL | NO APLICA | PARCIAL | HECHO como diferencia | Cuore tiene CustomerCompanyAuthority, TenantAuthority y provisioning en Control Plane; falta flujo durable completo y auditoría. |
| ORG-02 | Lite tiene exactamente un Tenant por instalación y ningún Tenant por Location. | NO APLICA | HECHO estáticamente | HECHO como diferencia | HECHO | Edition Profile, índice único por instalación y bootstrap Owner. |
| ORG-03 | Lite no tiene entidad Organization/CustomerCompany separada: Tenant es su única organización conceptual. | NO APLICA | HECHO como decisión de modelo | HECHO como diferencia | HECHO | No crear Organization Lite para imitar la topología de Cuore. |
| ORG-04 | Super Organization, Platform User y Platform Membership permanecen fuera del Tenant cliente. | HECHO estáticamente | NO APLICA | HECHO | HECHO como diferencia | Cuore dispone de autoridades de plataforma separadas; Lite no implementa plataforma. |

## 13. LOC — Locations — bloqueado hasta aprobación

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| LOC-01 | Location Authority, modelo físico, membership y transferencia de Location. | BLOQUEADO | BLOQUEADO | HECHO como decisión | HECHO como decisión | Pendiente de aprobación explícita del modelo físico. No implementar por ahora. |

## 14. CTX — Execution Context y propagación a consumidores

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| CTX-01 | Execution Context inmutable y validado con principal, instalación, scope, Tenant/Location y correlation ID. | HECHO | HECHO | HECHO | HECHO | src/core/execution/execution-context.ts independiente en ambos. |
| CTX-02 | Solo Session/Auth Authority o un emisor de servicio confiable construye contexto autenticado. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Factoría valida estructura, no autentica; Session Authority la usa. Auditar todas las rutas y canales. |
| CTX-03 | Ningún endpoint, job, evento o MCP acepta tenantId/roles/edition del payload como autoridad. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Auditoría transversal pendiente; la existencia del contexto no demuestra adopción por todos los consumidores. |
| CTX-04 | Contexto y repositorios conservan aislamiento en lecturas/escrituras y operaciones cross-owner. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Cierre coordinado con Fases 3 y 4; prohibido acceso raw cross-owner. |
| CTX-05 | Contexto Platform separado de Tenant Context y sin tenantId. | HECHO estáticamente | NO APLICA | HECHO | HECHO como diferencia | Cuore PlatformMembership/Session scope; Lite no emite Platform Context. |
| CTX-06 | Location context solo puede activarse después de membership/autoridad Location aprobada. | BLOQUEADO | BLOQUEADO | HECHO como decisión | HECHO como decisión | El campo opcional del contrato no habilita autoridad física. |

## 15. PUB — Resolución pública y dominios

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| PUB-01 | Resolver hostname normalizado y verificado mediante autoridad dedicada, no desde datos del cliente. | PARCIAL | PARCIAL | HECHO | PARCIAL | Cuore tiene TenantDomainAuthority; Lite debe mantener resolución local de su publicación sin inventar CustomerCompany. |
| PUB-02 | Public Resolution Context separado de TenantUserContext y PlatformUserContext. | PARCIAL | PARCIAL | HECHO | HECHO | Contrato y separación documentados; falta verificar wiring de cada ruta pública. |
| PUB-03 | Fast path público: lookup acotado, proyección publicada y sin consultas innecesarias de Membership/ACL/módulos. | PARCIAL | PARCIAL | HECHO | PARCIAL | No fijar SLO numérico sin mediciones; comprobar que Lite resuelve su único Tenant sin discovery multi-tenant. |
| PUB-04 | Super Empresa pública se resuelve en registry de plataforma, nunca como Tenant ficticio. | HECHO estáticamente | NO APLICA | HECHO | HECHO como diferencia | Exclusivo de Cuore. |

## 16. DAT — Persistencia, integridad y auditoría

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| DAT-01 | Migrar datos de producción V1 a V2. | NO APLICA | NO APLICA | HECHO como exclusión | HECHO como exclusión | Decisión explícita: V1 permanece intacta y V2 instala base/volúmenes propios; no ejecutar migración. |
| DAT-02 | Índices, unicidad y arranque frente a datos duplicados/inconsistentes. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Índices definidos; falta preflight/reconciliación segura para instalaciones con registros previos y prueba de concurrencia. |
| DAT-03 | Auditoría durable de bootstrap, cambios de identidad, Membership, Tenant y Platform. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Cuore tiene auditoría de plataforma en parte del Control Plane; falta cobertura común y eventos durables de todos los owners. |
| DAT-04 | Workflows cross-owner son idempotentes, recuperables y con compensación/reconciliación explícita. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | BootstrapCoordinator ofrece lease/checkpoints; completar su uso en provisionamiento y recuperación de cada autoridad. |

## 17. SEC — Seguridad, MFA y recuperación

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| SEC-01 | MFA TOTP para operaciones de plataforma Cuore, con step-up y anti-replay. | PARCIAL | NO APLICA | HECHO | HECHO como diferencia | PlatformMfaAuthority y rutas existen; completar recuperación, códigos de emergencia y auditoría. |
| SEC-02 | MFA de cuentas Tenant (si se exige en el producto) con enrolamiento, verificación, recuperación y revocación. | NO HECHO | NO HECHO | PARCIAL | PARCIAL | No copiar MFA de plataforma a Lite; definir contrato Tenant común. |
| SEC-03 | Recuperación de Owner sin endpoint secreto ni bypass de MFA. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Definir recuperación administrativa/local segura y revocación de sesiones; no existe cierre completo. |
| SEC-04 | Separación de claves para firma, cifrado, tokens y referencias opacas; rotación y versionado. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | La auditoría V1 lo exige; confirmar implementación en owners y configuración de cada edición. |
| SEC-05 | Protección frente a takeover de bootstrap, replay, enumeración, CSRF y abuso de login. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Hay lease/fencing, controles same-origin y rate limits parciales; falta prueba adversarial integral. |

## 18. DOC — Documentación y cierre de paridad

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| DOC-01 | Especificación normativa y este TODO enlazados desde README y documentos de adopción. | HECHO | HECHO | HECHO | HECHO | Enlaces obligatorios desde README de paridad y especificación/adopción de Fase 2. |
| DOC-02 | Documentar estado real por fichero/authority, rutas conectadas, gaps y SHA. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Actualizar evidencias a medida que avance el código; separar hechos actuales de planes históricos. |
| DOC-03 | Resolver contradicciones de identidad, Organization, Tenant, Location, migración y core compartido. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | La decisión vigente es independencia de repositorios, Lite sin Organization separada, no migración V1 y Location bloqueada. |
| DOC-04 | Matriz de paridad refleja contratos comunes y diferencias de edición autorizadas. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Registrar por requisito evidencia concreta de ambos repositorios y la razón de cada NO APLICA. |
| DOC-05 | Inventario de API/commands y ownership por autoridad completo. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | No declarar una authority terminada si sus rutas/consumidores no están conectados. |

## 19. VER — Verificación y gates de aceptación

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| VER-01 | Auditoría estática de cada requisito y rutas/consumidores conectados. | HECHO como baseline | HECHO como baseline | HECHO | HECHO | Esta baseline es estática y no certifica runtime. |
| VER-02 | Build y typecheck de backend/frontend o runtime aplicable. | NO VERIFICADO | NO VERIFICADO | HECHO como gate | HECHO como gate | No ejecutar sin autorización expresa. |
| VER-03 | Tests unitarios, integración, concurrencia, seguridad y regresión. | NO VERIFICADO | NO VERIFICADO | HECHO como gate | HECHO como gate | No ejecutar sin autorización expresa. |
| VER-04 | Verificación HTTP de login, bootstrap, sesión, logout, Tenant y Membership. | NO VERIFICADO | NO VERIFICADO | HECHO como gate | HECHO como gate | Requiere entorno de prueba autorizado. |
| VER-05 | Verificación de seguridad negativa: Tenant spoofing, takeover, replay, CSRF, último Owner y aislamiento. | NO VERIFICADO | NO VERIFICADO | HECHO como gate | HECHO como gate | La revisión estática no sustituye pruebas adversariales. |
| VER-06 | Verificación de resolución pública, hostname, caché y fast path. | NO VERIFICADO | NO VERIFICADO | HECHO como gate | HECHO como gate | Medir antes de fijar presupuestos/SLO. |
| VER-07 | Despliegue independiente, health/readiness, backup y rollback de ambas ediciones. | NO VERIFICADO | NO VERIFICADO | HECHO como gate | HECHO como gate | V1 debe permanecer intacta; despliegues requieren autorización expresa. |
| VER-08 | Comparación de comportamiento y contratos Cuore/Lite con diferencias aprobadas. | NO VERIFICADO | NO VERIFICADO | HECHO como gate | HECHO como gate | La fase conjunta no se cierra si una edición falla un requisito común. |

## 20. Orden obligatorio de ejecución

1. GOV-04/05 y DOC-02/03: reconciliar especificación y evidencias con las decisiones vigentes.
2. INS-04..09 y DAT-02/04: cerrar bootstrap/readiness, preflight y recuperación antes de ampliar flujos.
3. ACC-01..04, CRED-01..02 y AUTH-01..03: cerrar ciclo de cuenta, credenciales, login, límites y federación.
4. SES-01..09: completar emisión, resolución, revocación, refresh, cookies y propagación del estado de sesión.
5. MEM-01..05 y ROLE-01..03: cerrar membership, roles, Owner, invitaciones y lifecycle de miembros.
6. TEN-01/02 y ORG-01..04: cerrar lifecycle de Tenant y topología Company→Tenants→Owners en Cuore; preservar Tenant único en Lite.
7. CTX-01..06: auditar propagación del contexto y consumidores. Location permanece bloqueado.
8. PUB-01..04: completar resolución pública y fast path independiente por edición.
9. IDN-01..03 y SEC-01..05: completar Parties, Relationships, federación, MFA y recuperación conforme al alcance aprobado.
10. DAT-01..04 y DOC-01..05: reconciliar integridad, auditoría, ownership, rutas y evidencia.
11. VER-02..08: ejecutar gates solo con autorización expresa.

## 21. Criterio de cierre de Fase 2

La Fase 2 solo se cierra cuando:
- todos los requisitos comunes están HECHO en código independiente en Cuore y Lite;
- las diferencias de edición están justificadas como NO APLICA y no como bypass;
- no hay Tenant/Organization/Platform scope impuesto por el cliente;
- bootstrap y recuperación son idempotentes, resistentes a concurrencia/takeover y auditables;
- Accounts, Credentials, Sessions, Memberships, Tenant y Execution Context tienen owners y lifecycle completos;
- los consumidores privados resuelven contexto y autorización desde servidor;
- la resolución pública conserva su fast path y no mezcla identidad privada;
- la documentación y matriz reflejan exactamente el código;
- los gates de ejecución y despliegue autorizados tienen evidencia en ambas ediciones.

**Estado inicial:** baseline estática a 18-12-2026. Las casillas NO VERIFICADO siguen abiertas. La Fase 2 no se declara terminada por crear este TODO.

## 23. Continuación de auditoría GOV — 18-12-2026

- **Independencia de código (ambos repositorios):** Cuore package `@bee/core`; Lite package `@bee/cuore-lite`. Lite no declara dependencia del paquete Cuore. Se inspeccionaron los imports de Edition Profile, Installation Authority, Bootstrap Coordinator, Tenant Authority, Execution Context, Membership Authority y Session Authority en ambos árboles: cada edición importa sus propios módulos locales y dependencias de plataforma comunes (Node/Mongo), no código del otro repositorio.
- **Paridad:** se mantiene PARCIAL; la presencia de authorities homólogas no demuestra por sí sola equivalencia de flujos, invariantes, errores, persistencia o consumidores. Esa demostración corresponde a los bloques EDT–CTX y a los gates VER.
- **Reconciliación documental realizada:** README Cuore/Lite; especificación y adopción Fase 2; ADR de empresas/tenancy; ADR de control plane; baseline histórico de core compartido; matriz global de trazabilidad; matriz global de edición; tenant-model Lite; alineación V2 Lite; diferencias aprobadas Fase 1; estrategia de migración V1; registro de ownership/migración; auditorías de descubrimiento del runtime Lite.
- **V1:** las estrategias de migración que se conservan son prospectivas y no autorizan migración de producción en Fase 2. V1 permanece intacta. Se mantiene GOV-06 PARCIAL hasta completar el barrido de todas las referencias históricas.
- **Location:** sigue BLOQUEADO. Se corrigieron referencias documentales que afirmaban varias Locations operativas en Lite. No se implementó modelo físico ni authority.
- **Límite:** inspección estática de GitHub. No se ejecutaron builds, typechecks, tests, Actions, instalaciones, migraciones, HTTP, navegador ni despliegues.


## 24. Cierre documental y de gobierno GOV — 18-12-2026

- **GOV-03:** HECHO estáticamente en ambas ediciones. La independencia física de paquetes/imports y las authorities locales están acreditadas; los contratos comunes y diferencias permitidas están fijados en la matriz de paridad idéntica. La verificación de comportamiento no se anticipa: se mantiene como gate transversal EDT–CTX y VER-08.
- **GOV-04:** HECHO documentalmente. Se corrigieron las contradicciones residuales sobre core compartido, Organization Lite y múltiples Locations Lite. Los ADRs históricos quedan expresamente supersedidos y no normativos.
- **GOV-06:** HECHO documentalmente. V1 permanece intacta; cualquier estrategia o mapping es futuro/prospectivo. Fase 2 no ejecuta ni autoriza migración de datos.
- **GOV-07:** permanece BLOQUEADO por decisión expresa del usuario: no crear modelo físico, colección, authority, API, UI, membership, scope ni transferencia de Location. El bloqueo es una condición de gobierno satisfecha, no trabajo pendiente que deba implementarse.
- **Alcance de cierre:** GOV-01..06 cerrados; GOV-07 cerrado como restricción bloqueante. Los gates de comportamiento/runtime siguen abiertos en sus bloques EDT–VER y no se declaran certificados por esta auditoría.
- **Verificación realizada:** ambos TODO maestros se actualizan con el mismo contenido y se comprueba igualdad byte-a-byte. Matriz de paridad ya idéntica en ambos repositorios. No se ejecutaron builds, typechecks, tests, Actions, instalaciones, migraciones, HTTP, navegador ni despliegues.


## 25. Cierre estático EDT — 18-12-2026

- **EDT-01:** HECHO estáticamente en ambas ediciones. La configuración de edición se valida en el servidor al cargar variables de entorno; el perfil se resuelve al iniciar el proceso y se inyecta en las authorities. Lite solo admite la edición `lite`. El perfil es inmutable en runtime.
- **EDT-02:** HECHO estáticamente en ambas ediciones. El perfil solo describe topología y políticas estructurales. No contiene roles, permisos, capabilities, licencias ni entitlements comerciales.
- **Corrección de seguridad/modelo:** `locationPolicy` ahora es `blocked-until-approved` en ambos perfiles. Se elimina la afirmación anterior `multiple-per-tenant`, que podía interpretarse como habilitación del modelo Location pese al bloqueo GOV-07.
- **Límite de evidencia:** revisión de código y wiring de arranque en GitHub. No se ejecutaron builds, typechecks, tests, Actions, instalaciones, migraciones, HTTP, navegador ni despliegues. La verificación de comportamiento sigue pendiente de los gates VER.


## 26. Auditoría INS — 18-12-2026

- **INS-01/02:** Installation Authority de ambos repos persiste una identidad canónica por base de datos. `BEE_INSTALLATION_ID` es una aserción de despliegue comparada con el valor persistido; no es una identidad elegida por el cliente.
- **INS-03:** el coordinador durable implementa estados, lease con vencimiento, fencing token, binding de sujeto mediante fingerprint, checkpoints, renovación y finalización condicionada a pasos. Lite lo integra en el bootstrap inicial. Cuore lo instancia al arrancar, pero el endpoint de bootstrap de plataforma todavía no lo utiliza; INS-05 permanece PARCIAL.
- **INS-04 (Lite):** el bootstrap crea/reutiliza el Tenant de instalación llamado `tenant`, crea/reutiliza Owner y credencial sin sobrescribir una credencial existente, crea Membership y activa Tenant. Los checkpoints se guardan tras cada paso y el flujo verifica la consistencia si el estado ya figura completed.
- **INS-05 (Cuore):** el endpoint crea Account, Credential, Super Organization y Super Admin sin Tenant cliente ficticio. Falta integrar el coordinador durable, por lo que repetición/concurrencia y recuperación global no se consideran cerradas.
- **INS-06 (Cuore):** provisioning Company→Tenant→Owner existe y usa ledger de idempotencia del Control Plane; no equivale todavía a workflow coordinado con fencing/checkpoints entre authorities. Permanece PARCIAL.
- **INS-07 (Lite):** el Tenant Authority valida cardinalidad por Edition Profile y mantiene índice único parcial por installationId para Lite; creación Lite está reservada a bootstrap.
- **INS-08:** Lite expone readiness detallado y comprueba Tenant único activo, estado completed, pasos requeridos, Owner activo y credencial. Cuore expone readiness de identidad de plataforma y estado de bootstrap, pero al no integrar el coordinador en su ruta de bootstrap no puede acreditar el ciclo completo.
- **INS-09:** NO VERIFICADO en ambas ediciones. La inspección estática no acredita ausencia de secretos en todos los logs, errores, traces y telemetría.
- **Límite:** no se ejecutaron builds, typechecks, tests, Actions, instalaciones, migraciones, peticiones HTTP, navegador ni despliegues. No se declaran cerrados los requisitos parciales ni los gates dinámicos.


## 27. Cierre de implementación INS — 18-12-2026

- **INS-01/02:** identidad de instalación persistida y configuración tratada como aserción, no identidad de cliente.
- **INS-03:** coordinador independiente por repositorio con lease, fencing, subject fingerprint, checkpoints y recuperación. Cuore Platform Bootstrap ya está conectado; Lite Owner Bootstrap mantiene su integración.
- **INS-04:** Lite crea Tenant `tenant`, Owner, credencial, Membership y activa Tenant con checkpoints y readiness consistente.
- **INS-05:** Cuore crea Account, Credential, Super Organization y primer Super Admin en scope Platform, sin Tenant cliente ficticio; todos los pasos quedan registrados y cercados por lease.
- **INS-06:** provisioning Company→Tenant→Owner usa ledger durable del Control Plane con idempotency key, hash de request, execution token, takeover y checkpoints renovables por paso. El fencing impide que una ejecución antigua confirme el resultado tras takeover.
- **INS-07:** Lite rechaza un segundo Tenant en authority/índice; no existe Organization separada ni Location.
- **INS-08:** readiness expone estado, pasos, lease y las invariantes de identidad/Owner propias de cada edición.
- **INS-09:** política documental HECHO; código permanece NO VERIFICADO hasta revisar/ejecutar exhaustivamente logs, errores, traces y telemetría. No se simula una verificación no realizada.
- **Evidencia:** commits de código y documentación en esta tanda; inspección estática de los wiring y consumers citados en las filas. No se ejecutaron builds, typechecks, tests, Actions, instalaciones, migraciones, peticiones HTTP, navegador ni despliegues.
- **Resultado:** implementación y documentación INS cerradas estáticamente. El único gate abierto es la verificación de no exposición de secretos (INS-09) y la ejecución dinámica de readiness/bootstrap; se conserva como NO VERIFICADO hasta autorización de los gates.


## 28. Auditoría ACC — 18-12-2026

- **ACC-01 — HECHO:** Account Authority conserva únicamente identidad/perfil mínimo y estado. Cuore usa namespace global; Lite usa namespace local de instalación. Credential Authority conserva el secreto en una colección separada.
- **ACC-02 — HECHO estáticamente:** email normalizado con trim/lowercase e índice único en ambos repositorios. El bootstrap Lite gestiona duplicate key y relee la cuenta concurrente. La concurrencia real de MongoDB queda NO VERIFICADA.
- **ACC-03 — HECHO estáticamente:** scrypt v1, salt aleatoria, parámetros explícitos, comparación constante y cálculo dummy cuando la cuenta no existe. Cada repositorio mantiene su implementación.
- **ACC-04 — HECHO estáticamente:** Account Authority solo permite deshabilitar cuando Session Authority ha registrado su callback. Deshabilitar persiste el estado y revoca las sesiones del principal; emisión y resolución consultan el estado actual. La doble comprobación en `issue` cierra la carrera de inserción frente a deshabilitación. Reactivar no recupera sesiones revocadas.
- **Documentación:** `phase-2-account-authority.md` creada con el mismo contenido contractual en Cuore y Lite.
- **Paridad:** se mantienen namespaces y valores de estado distintos, pero las garantías de separación, unicidad, credenciales y revocación son equivalentes.
- **Límites:** no se añadió endpoint administrativo de disable, registro público, recuperación, MFA ni federación; no son requisitos ACC-01..04 y permanecen en sus bloques correspondientes.
- **Verificación:** inspección estática de authorities, wiring en constructores e índices. No se ejecutaron tests, build, typecheck, MongoDB, pruebas concurrentes, HTTP ni navegador.
- **Resultado:** ACC-01..04 cerrados estáticamente en ambas implementaciones; los gates de ejecución/concurrencia permanecen NO VERIFICADOS.


## 29. Auditoría CRED — 18-12-2026

- **CRED-01:** HECHO estáticamente en ambas ediciones. Cuore incorpora `POST /auth/password`; Lite conserva el endpoint ya conectado. Ambos validan sesión humana, contraseña actual, política de longitud, rechazo de reutilización, compare-and-set de la credencial y revocación de todas las sesiones. La cookie se invalida cuando el transporte es cookie. Los cambios correctos dejan evento de auditoría sin material secreto.
- **CRED-02:** PARCIAL en ambas ediciones. Las authorities implementan emisión de token de recuperación, persistencia solo del hash SHA-256, caducidad de 30 minutos, un token activo por cuenta, límite de tres solicitudes por cuenta/hora, consumo atómico de un solo uso y auditoría. El token claro solo se devuelve a un llamador interno para entrega externa.
- **Bloqueo de cierre CRED-02:** no existe en ninguno de los repositorios un proveedor/canal de correo transaccional configurado. No se expone el token en una respuesta pública ni se finge una entrega. Faltan adaptador de entrega, rutas de solicitud/confirmación con anti-enumeración y revocación de sesiones tras recuperación. Se mantiene PARCIAL hasta integrar esos componentes.
- **Documentación:** `phase-2-credential-authority.md` creada idéntica en ambos repositorios y enlazada como evidencia de CRED.
- **Paridad:** ambas ediciones tienen las mismas garantías estáticas en Credential Authority; los almacenes y runtimes permanecen independientes. Lite no implementa recuperación de Platform/Super Admin.
- **Verificación:** inspección estática de authorities, rutas y wiring. No se ejecutaron build, typecheck, tests, MongoDB, concurrencia, HTTP, navegador ni despliegues.


## 30. Reconciliación de fase y evidencias — 21-12-2026

- **HEAD Cuore inspeccionado:** `919588b39882871cf8bc82d4b951d8f77d8a2bcb`.
- **HEAD Lite inspeccionado:** `dbd45834ea8867af7b0e2e7a1afa8bc84a93def3`.
- **SES-05:** permanece NO HECHO en ambas ediciones. No se encontró refresh rotation atómica, detección de reutilización y revocación de familia; la sesión actual usa tokens opacos persistidos por hash y revocación por sesión/principal/Tenant.
- **CRED-02:** permanece PARCIAL. El token de recuperación se genera y persiste hasheado con expiración/límites/consumo, pero falta delivery adapter, endpoints públicos anti-enumeración/confirmación y revocación de sesiones tras reset.
- **CTX-02..04:** permanecen PARCIALES hasta inventariar y conectar todos los emisores/consumidores (HTTP, operaciones administrativas, workers/jobs, eventos y MCP). La existencia de `ExecutionContext` no acredita propagación universal.
- **PUB-01..03:** permanecen PARCIALES en Cuore hasta verificar autoridad de hostname, fast path, proyección pública y caché sin fan-out. No se ejecutó medición HTTP.
- **SEC-01:** MFA de plataforma está conectado para operaciones protegidas, pero el cierre requiere revisar anti-replay, recuperación, rotación y cobertura de todas las operaciones sensibles.
- **DOC-02..05:** siguen PARCIALES; esta actualización fija HEADs y evidencia de los gaps identificados, pero no sustituye el inventario exhaustivo de authorities, rutas y ownership.
- **GOV-07 / LOC-01 / CTX-06:** siguen BLOQUEADOS por la decisión expresa de no implementar Location sin aprobación. No crear modelo, colección, authority, API, UI, membership, scope ni transferencia.
- **VER-02..08:** NO VERIFICADO; no se ejecutaron build, typecheck, tests, concurrencia, HTTP, navegador, Actions ni despliegues.
- **Resultado:** Fase 2 continúa PARCIAL en ambas ediciones. No se modifica código de identidad/sesión en esta reconciliación; se mantiene el orden de cierre antes de iniciar la implementación de Fase 3.
