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
- Baseline auditada: Cuore V2 6b8aeb61836436f0e91bd679ef5c6d492f5f2b24; Lite 4db45b1cfb8f68dd1b170189d29a3770f7d7952d.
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

## 1. Gobierno, especificación y paridad

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| GOV-01 | Mantener este TODO maestro enlazado desde los documentos de Fase 2 de ambos repositorios. | HECHO | HECHO | HECHO | HECHO | Este mismo fichero debe existir en ambos repositorios y conservar el mismo contenido. |
| GOV-02 | Actualizar estados y evidencia junto al cambio que implemente/cierre código. | HECHO como regla | HECHO como regla | HECHO | HECHO | No cerrar retrospectivamente sin inspección del HEAD real. |
| GOV-03 | Mantener dos implementaciones independientes con contratos y aceptación equivalentes. | HECHO como decisión | HECHO como decisión | HECHO | HECHO | No importar código de Cuore desde Lite ni presentar similitud de archivos como dependencia. |
| GOV-04 | Reconciliar documentos históricos que aún hablan de Core compartido, Organization Lite o migración V1. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Cuore Fase 2 contiene texto histórico de implementación compartida; Lite conserva planes de feature anteriores al código actual. |
| GOV-05 | Mantener una matriz de paridad con diferencias intencionales y brechas reales. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Actualizar la matriz global con evidencia de código de esta fase, no solo decisiones documentales. |
| GOV-06 | Respetar la decisión de no migrar datos V1 y conservar V1 intacta. | NO APLICA | NO APLICA | PARCIAL | PARCIAL | La especificación antigua aún menciona mapping/migración; sustituirlo por instalación nueva independiente y no migración. |
| GOV-07 | No implementar Location sin aprobación explícita del modelo físico. | BLOQUEADO | BLOQUEADO | HECHO como decisión | HECHO como decisión | Contexto puede reservar el campo; no crear autoridad, colección, endpoints ni UI de Location. |

## 2. Edition Profile e identidad de instalación

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| EDT-01 | Edition Profile estructural resuelto por configuración del servidor, no por el cliente. | HECHO | HECHO | HECHO | HECHO | src/core/edition/edition-profile.ts en ambos; límites de Tenant y Platform Identity distintos por edición. |
| EDT-02 | Edition Profile no concede permisos ni entitlements comerciales. | PARCIAL | PARCIAL | HECHO | HECHO | Mantener el perfil como topología/estructura; capabilities y entitlements pertenecen a sus authorities posteriores. |
| INS-01 | Installation Authority genera y persiste una identidad estable por instalación. | HECHO | HECHO | HECHO | HECHO | src/core/installation/installation-authority.ts; documento canónico de instalación en Mongo. |
| INS-02 | Configuración explícita de Installation ID funciona como aserción, nunca como identidad libre del cliente. | HECHO | HECHO | HECHO | HECHO | Comparar configuración con identidad persistida y fallar ante discrepancia. |
| INS-03 | Bootstrap Coordinator durable con lease, fencing token, checkpoints y recuperación de operación. | HECHO | HECHO | HECHO | HECHO | src/core/installation/bootstrap-coordinator.ts; verificar que cada flujo de dominio lo usa de extremo a extremo. |
| INS-04 | Bootstrap Lite crea Tenant tenant, Account Owner, credencial, Membership Owner y activa Tenant en orden idempotente. | NO APLICA | HECHO | NO APLICA | PARCIAL | src/core/installation/lite-owner-bootstrap.ts conectado en src/index.ts. Comprobar el flujo real y actualizar docs de adopción/feature. |
| INS-05 | Bootstrap Cuore de plataforma crea Super Organization y primer Super Admin sin crear Tenant cliente ficticio. | HECHO | NO APLICA | HECHO | HECHO como diferencia | POST /auth/platform/bootstrap, PlatformOrganizationAuthority y PlatformMembershipAuthority. Requiere auditoría dinámica de repetición/concurrencia. |
| INS-06 | Provisionamiento Cuore de CustomerCompany → uno o varios Tenants → Owner por Tenant. | PARCIAL | NO APLICA | PARCIAL | HECHO como diferencia | Platform Control Plane provisiona Company/Tenant/Owner; falta demostrar operación durable completa, idempotencia global y recuperación ante fallo parcial. |
| INS-07 | Lite rechaza un segundo Tenant en todos los caminos de escritura, no solo en UI. | NO APLICA | HECHO | HECHO como diferencia | HECHO | Edition Profile, Tenant Authority e índice único parcial por installationId; auditar todos los canales futuros. |
| INS-08 | Readiness distingue bootstrap incompleto, recuperación requerida y Tenant/Owner activos. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Lite valida consistencia si bootstrap figura completed; falta contrato integral de readiness/diagnóstico para ambas ediciones. |
| INS-09 | Ninguna credencial inicial, password o token aparece en logs, errores o telemetría. | NO VERIFICADO | NO VERIFICADO | PARCIAL | PARCIAL | Requiere revisión de todos los logs y ejecución controlada; no inferir por ausencia de logs visibles. |

## 3. Cuentas, credenciales e identidad

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| ACC-01 | Account Authority posee el perfil y estado de cuenta; Credential Authority posee secretos de autenticación. | HECHO | HECHO | HECHO | HECHO | Cuore global_accounts; Lite lite_accounts; credenciales en colecciones separadas. La diferencia de ámbito debe permanecer explícita. |
| ACC-02 | Unicidad y normalización de email/login con índices de owner. | HECHO | HECHO | HECHO | HECHO | Índices únicos sobre emailNormalized/email normalizado. La creación concurrente debe verificarse. |
| ACC-03 | Password hashing versionado, salt aleatoria, comparación constante y parámetros explícitos. | HECHO | HECHO | HECHO | HECHO | Scrypt y versión 1 en ambos repositorios; no compartir implementación física. |
| ACC-04 | Login local crea sesión solo tras validar cuenta, credencial, Tenant y Membership. | HECHO | HECHO | PARCIAL | PARCIAL | Rutas /auth/login en ambas ediciones; validar diferencias de rate limit, cookie, proxy y errores. |
| ACC-05 | Rate limiting de login y operaciones sensibles, con IP de cliente obtenida de proxy confiable. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Lite tiene LoginRateLimitAuthority; Cuore usa estado de fallos en memoria en la ruta observada. Falta política de proxy y garantías multi-instancia. |
| ACC-06 | Cambio autenticado de contraseña con verificación de contraseña actual y revocación de sesiones. | PARCIAL | HECHO | PARCIAL | PARCIAL | Lite implementa /auth/password y revoca sesiones; comprobar paridad de endpoint y comportamiento en Cuore. |
| ACC-07 | Recuperación de contraseña/Owner con token de un solo uso, hash, caducidad, límites y auditoría. | NO HECHO | NO HECHO | PARCIAL | PARCIAL | No se encontró flujo conectado completo. Definir recuperación segura sin endpoint secreto universal. |
| ACC-08 | Federación OAuth/OIDC y linking/unlinking seguro de identidades externas. | NO HECHO | NO HECHO | PARCIAL | PARCIAL | No se encontró autoridad/lifecycle completo en el árbol Fase 2; no auto-vincular por email. |
| ACC-09 | Bee Identity posee Parties y atributos personales/empresariales, separado de Account. | NO HECHO | NO HECHO | PARCIAL | PARCIAL | Account no equivale a Party; evitar duplicar personas/empresas en Accounts o módulos. |
| ACC-10 | Bee Relationships posee relaciones tipadas y temporales entre Parties. | NO HECHO | NO HECHO | PARCIAL | PARCIAL | No se encontró owner/runtime de Relationships implementado en estos repositorios. |
| ACC-11 | Deshabilitar una cuenta invalida sesiones y evita nuevas emisiones. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Session Authority comprueba estado de cuenta al resolver; completar y verificar invalidación inmediata en todos los canales. |

## 4. Sesiones y autenticación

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

## 5. Membership, roles y ownership

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| MEM-01 | Membership de cuenta a Tenant con unicidad account/user + tenant y estado explícito. | HECHO | HECHO | HECHO | HECHO | Membership Authority e índices únicos en ambos. |
| MEM-02 | Resolver Membership activa desde Execution Context, nunca desde tenantId libre del cliente. | HECHO | HECHO | HECHO | HECHO | resolveCurrent consume contexto tenant-scoped. |
| MEM-03 | Catálogo de roles, roles custom y restrictions tiene política efectiva por acción. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Existen roles/IDs y restricciones; falta enforcement uniforme y matriz de permisos real (Fase 3 dependiente). |
| MEM-04 | Owner único por Tenant y protección atómica del último Owner. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Lite tiene índice parcial único y bootstrap Owner; falta ciclo completo de transferencia/último Owner. Cuore permite Owner por Tenant; falta probar invariantes globales. |
| MEM-05 | Invitación, aceptación, expiración, revocación y reenvío de invitaciones. | NO HECHO | NO HECHO | PARCIAL | PARCIAL | No se encontró flujo completo conectado. |
| MEM-06 | Alta, suspensión, reactivación y revocación de Membership con auditoría. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Hay rutas de gestión y estados; completar comandos y auditoría de lifecycle. |
| MEM-07 | Cambio de Tenant activo en Cuore exige Membership y autorización del Tenant destino. | PARCIAL | NO APLICA | PARCIAL | HECHO como diferencia | Lite resuelve su único Tenant; Cuore necesita selector/cambio seguro si hay varias memberships. |
| MEM-08 | Referencias públicas de miembros/cursors son opacas, acotadas y no autorizan por sí mismas. | HECHO estáticamente | HECHO estáticamente | HECHO | HECHO | Referencias efímeras en rutas de miembros; owner vuelve a autorizar. Verificar expiración y scope en ejecución. |

## 6. Tenancy, organizaciones y diferencias estructurales

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| TEN-01 | Tenant Authority posee creación, estado, activación y consulta de Tenant. | PARCIAL | PARCIAL | HECHO | HECHO | Autoridades conectadas; lifecycle completo, auditoría y recuperación requieren revisión adicional. |
| TEN-02 | CustomerCompany puede tener varios Tenants; cada Tenant tiene Owner propio. | PARCIAL | NO APLICA | PARCIAL | HECHO como diferencia | Cuore tiene CustomerCompanyAuthority, TenantAuthority y provisioning en Control Plane; falta flujo durable completo y auditoría. |
| TEN-03 | Lite tiene exactamente un Tenant por instalación y ningún Tenant por Location. | NO APLICA | HECHO estáticamente | HECHO como diferencia | HECHO | Edition Profile, índice único por instalación y bootstrap Owner. |
| TEN-04 | Lite no tiene entidad Organization/CustomerCompany separada: Tenant es su única organización conceptual. | NO APLICA | HECHO como decisión de modelo | HECHO como diferencia | HECHO | No crear Organization Lite para imitar la topología de Cuore. |
| TEN-05 | Super Organization, Platform User y Platform Membership permanecen fuera del Tenant cliente. | HECHO estáticamente | NO APLICA | HECHO | HECHO como diferencia | Cuore dispone de autoridades de plataforma separadas; Lite no implementa plataforma. |
| TEN-06 | Location Authority, modelo físico, membership y transferencia de Location. | BLOQUEADO | BLOQUEADO | HECHO como decisión | HECHO como decisión | Pendiente de aprobación explícita del modelo físico. No implementar por ahora. |
| TEN-07 | Tenant suspendido/archivado impide nuevas sesiones y operaciones y define reactivación segura. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Estados y checks existen; completar efectos sobre sesiones, recursos, jobs y credenciales. |

## 7. Execution Context y propagación a consumidores

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| CTX-01 | Execution Context inmutable y validado con principal, instalación, scope, Tenant/Location y correlation ID. | HECHO | HECHO | HECHO | HECHO | src/core/execution/execution-context.ts independiente en ambos. |
| CTX-02 | Solo Session/Auth Authority o un emisor de servicio confiable construye contexto autenticado. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Factoría valida estructura, no autentica; Session Authority la usa. Auditar todas las rutas y canales. |
| CTX-03 | Ningún endpoint, job, evento o MCP acepta tenantId/roles/edition del payload como autoridad. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Auditoría transversal pendiente; la existencia del contexto no demuestra adopción por todos los consumidores. |
| CTX-04 | Contexto y repositorios conservan aislamiento en lecturas/escrituras y operaciones cross-owner. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Cierre coordinado con Fases 3 y 4; prohibido acceso raw cross-owner. |
| CTX-05 | Contexto Platform separado de Tenant Context y sin tenantId. | HECHO estáticamente | NO APLICA | HECHO | HECHO como diferencia | Cuore PlatformMembership/Session scope; Lite no emite Platform Context. |
| CTX-06 | Location context solo puede activarse después de membership/autoridad Location aprobada. | BLOQUEADO | BLOQUEADO | HECHO como decisión | HECHO como decisión | El campo opcional del contrato no habilita autoridad física. |

## 8. Resolución pública y dominios

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| PUB-01 | Resolver hostname normalizado y verificado mediante autoridad dedicada, no desde datos del cliente. | PARCIAL | PARCIAL | HECHO | PARCIAL | Cuore tiene TenantDomainAuthority; Lite debe mantener resolución local de su publicación sin inventar CustomerCompany. |
| PUB-02 | Public Resolution Context separado de TenantUserContext y PlatformUserContext. | PARCIAL | PARCIAL | HECHO | HECHO | Contrato y separación documentados; falta verificar wiring de cada ruta pública. |
| PUB-03 | Fast path público: lookup acotado, proyección publicada y sin consultas innecesarias de Membership/ACL/módulos. | PARCIAL | PARCIAL | HECHO | PARCIAL | No fijar SLO numérico sin mediciones; comprobar que Lite resuelve su único Tenant sin discovery multi-tenant. |
| PUB-04 | Super Empresa pública se resuelve en registry de plataforma, nunca como Tenant ficticio. | HECHO estáticamente | NO APLICA | HECHO | HECHO como diferencia | Exclusivo de Cuore. |

## 9. Migración, datos y auditoría

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| DAT-01 | Migrar datos de producción V1 a V2. | NO APLICA | NO APLICA | HECHO como exclusión | HECHO como exclusión | Decisión explícita: V1 permanece intacta y V2 instala base/volúmenes propios; no ejecutar migración. |
| DAT-02 | Índices, unicidad y arranque frente a datos duplicados/inconsistentes. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Índices definidos; falta preflight/reconciliación segura para instalaciones con registros previos y prueba de concurrencia. |
| DAT-03 | Auditoría durable de bootstrap, cambios de identidad, Membership, Tenant y Platform. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Cuore tiene auditoría de plataforma en parte del Control Plane; falta cobertura común y eventos durables de todos los owners. |
| DAT-04 | Workflows cross-owner son idempotentes, recuperables y con compensación/reconciliación explícita. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | BootstrapCoordinator ofrece lease/checkpoints; completar su uso en provisionamiento y recuperación de cada autoridad. |

## 10. Seguridad, MFA y recuperación

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| SEC-01 | MFA TOTP para operaciones de plataforma Cuore, con step-up y anti-replay. | PARCIAL | NO APLICA | HECHO | HECHO como diferencia | PlatformMfaAuthority y rutas existen; completar recuperación, códigos de emergencia y auditoría. |
| SEC-02 | MFA de cuentas Tenant (si se exige en el producto) con enrolamiento, verificación, recuperación y revocación. | NO HECHO | NO HECHO | PARCIAL | PARCIAL | No copiar MFA de plataforma a Lite; definir contrato Tenant común. |
| SEC-03 | Recuperación de Owner sin endpoint secreto ni bypass de MFA. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Definir recuperación administrativa/local segura y revocación de sesiones; no existe cierre completo. |
| SEC-04 | Separación de claves para firma, cifrado, tokens y referencias opacas; rotación y versionado. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | La auditoría V1 lo exige; confirmar implementación en owners y configuración de cada edición. |
| SEC-05 | Protección frente a takeover de bootstrap, replay, enumeración, CSRF y abuso de login. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Hay lease/fencing, controles same-origin y rate limits parciales; falta prueba adversarial integral. |

## 11. Documentación, auditoría y cierre de paridad

| ID | Requisito | Código Cuore | Código Lite | Docs Cuore | Docs Lite | Paridad / evidencia |
|---|---|---|---|---|---|---|
| DOC-01 | Especificación normativa y este TODO enlazados desde README y documentos de adopción. | HECHO | HECHO | HECHO | HECHO | Enlaces obligatorios desde README de paridad y especificación/adopción de Fase 2. |
| DOC-02 | Documentar estado real por fichero/authority, rutas conectadas, gaps y SHA. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Actualizar evidencias a medida que avance el código; separar hechos actuales de planes históricos. |
| DOC-03 | Resolver contradicciones de identidad, Organization, Tenant, Location, migración y core compartido. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | La decisión vigente es independencia de repositorios, Lite sin Organization separada, no migración V1 y Location bloqueada. |
| DOC-04 | Matriz de paridad refleja contratos comunes y diferencias de edición autorizadas. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | Registrar por requisito evidencia concreta de ambos repositorios y la razón de cada NO APLICA. |
| DOC-05 | Inventario de API/commands y ownership por autoridad completo. | PARCIAL | PARCIAL | PARCIAL | PARCIAL | No declarar una authority terminada si sus rutas/consumidores no están conectados. |

## 12. Verificación y gates de aceptación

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

## 13. Orden obligatorio de ejecución

1. GOV-04/05 y DOC-02/03: reconciliar especificación y evidencias con las decisiones vigentes.
2. INS-08/09 y DAT-02/04: cerrar bootstrap/readiness, preflight y recuperación antes de ampliar flujos.
3. ACC-05/06/07/08 y SES-05/07/08: completar autenticación, límites, cambio/recuperación de credenciales y lifecycle de sesión.
4. MEM-03/04/05/06/07: cerrar roles, Owner, invitaciones y lifecycle de Membership.
5. TEN-01/02/07: cerrar lifecycle de Tenant y provisioning Company→Tenant→Owner en Cuore; mantener el único Tenant en Lite.
6. CTX-02/03/04/05: auditar propagación del contexto y consumidores. Location permanece bloqueado.
7. PUB-01/02/03: completar resolución pública y fast path independiente por edición.
8. ACC-09/10 y SEC-01/02/03/04/05: completar identidad/relaciones y recuperación/MFA conforme al alcance aprobado.
9. DOC-04/05: reconciliar matriz, ownership, rutas y evidencia.
10. VER-02..08: ejecutar gates solo con autorización expresa.

## 14. Criterio de cierre de Fase 2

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
