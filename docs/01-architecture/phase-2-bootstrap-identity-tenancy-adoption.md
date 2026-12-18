# Fase 2 — adopción Lite de bootstrap, identidad y tenancy

- **Estado:** especificación de adopción Lite; la implementación es propia de este repositorio y su estado por requisito está en el [TODO maestro de Fase 2](lite-cuore-parity/phase-2-master-checklist.md).
- **Referencia de contratos:** Bee Cuore V2, rama `v2`.
- **Implementación:** Bee Cuore Lite, rama `main`, independiente de Cuore.
- **Matriz:** [Matriz de paridad de Fase 2](lite-cuore-parity/phase-2-parity-matrix.md).

> Cuore y Lite tienen repositorios, authorities, runtimes y ciclos de release independientes. La referencia Cuore define contratos y aceptación, no un core que Lite importe o ejecute. No inferir paridad por igualdad de nombres, rutas o SHA.

## 1. Perfil Lite no negociable

Una instalación Lite tiene exactamente un Tenant operativo. Ese Tenant es su única organización conceptual y tiene un único Owner inicial. No existe entidad CustomerCompany/Organization separada. El Tenant inicial se llama exactamente `tenant` y su nombre se puede editar después.

Lite no contiene Super Organization, Platform Identity, PlatformMembership ni Control Plane multi-tenant. No hay Owner por Location ni selector de Tenant. La cardinalidad se aplica en servidor en todos los canales de escritura, no solo en UI.

## 2. Contratos comunes y diferencias

Lite implementa sus propios owners y runtime para las garantías comunes: Installation, Edition Profile, Account, Credential, Authentication, Session, Membership, Tenant y Execution Context. Sus contratos y criterios de aceptación deben ser equivalentes a los de Cuore donde el concepto aplica.

Diferencias aprobadas:
- Un Tenant por instalación, con Owner único.
- No hay CustomerCompany/Organization separada.
- No hay scope Platform ni identidad global del operador.
- No hay selección de Tenant activo.
- No hay Location física hasta aprobación explícita.

El estado funcional detallado se registra en las filas `EDT`, `INS`, `ACC`, `CRED`, `AUTH`, `IDN`, `SES`, `MEM`, `ROLE`, `TEN`, `ORG`, `CTX`, `PUB`, `DAT` y `SEC` del TODO maestro.

## 3. Bootstrap Lite seguro y recuperable

El bootstrap local debe coordinar, con authorities propias:
1. Identidad persistida de instalación.
2. Edition Profile Lite resuelto por servidor.
3. Tenant único llamado `tenant`.
4. Account y Credential del Owner inicial.
5. Membership Owner activa para ese Tenant.
6. Activación/readiness únicamente cuando todos los pasos requeridos estén consistentes.

Debe ser idempotente, resistente a concurrencia/takeover, recuperable tras fallo parcial y auditable. Cualquier segundo Tenant debe rechazarse a nivel de authority/índice, independientemente del canal de entrada. Las credenciales iniciales no se registran. La implementación actual usa `BootstrapCoordinator` con lease, fencing token, subject fingerprint y checkpoints para Tenant, Owner account/credential, Owner membership y activación; readiness vuelve a comprobar Tenant único activo, Owner activo y credencial existente. La ausencia de secretos en todos los logs/traces requiere un gate dinámico y no se presume por esta descripción.

## 4. Identidad, sesión y contexto

- Account y Credential son owners separados; la cuenta no contiene el secreto.
- Party/Identity y Relationships no se duplican en Account ni en módulos consumidores.
- Login valida credencial, estado de cuenta, Tenant y Membership antes de emitir sesión.
- Session Authority persiste hashes de tokens opacos, comprueba expiración y revocación y resuelve contexto desde datos de servidor.
- Membership se resuelve desde Execution Context; nunca desde un `tenantId` libre del cliente.
- Lite no puede construir Platform Context por rol, campo, endpoint o configuración de cliente.
- Cambio de contraseña, recuperación, refresh, logout, suspensión y revocación siguen los mismos invariantes de seguridad que Cuore, implementados localmente.

## 5. Datos V1 — exclusión de migración

V1 permanece intacta. Esta fase no migra, copia, importa, transforma ni reasigna datos de producción V1 a Lite. Las auditorías V1 conservadas en el repositorio son referencias históricas de riesgos y ownership; no son mapping ejecutable ni autorización de migración. Una futura migración requerirá una fase separada y aprobación explícita.

No promover ni eliminar automáticamente registros residuales como `default`. No ejecutar backfills de identidad/tenant como parte de Fase 2.

## 6. Location — bloqueado

No implementar Location física, collection, authority, API, UI, membership, transferencias ni Owner por Location hasta aprobación explícita. No convertir Location en Tenant. Un campo opcional reservado en Execution Context no autoriza el scope.

## 7. Resolución pública

Lite resuelve siempre el único Tenant provisionado desde su registro local confiable. El hostname elige la publicación, no el Tenant. La ruta pública usa lookup acotado y proyección publicada/cacheable, sin consultar Membership, ACL o módulos privados innecesarios.

## 8. Evidencia de código Lite

La implementación propia se encuentra en este repositorio, entre otros, en:
- `src/core/edition/edition-profile.ts`
- `src/core/installation/installation-authority.ts`
- `src/core/installation/bootstrap-coordinator.ts`
- `src/core/installation/lite-owner-bootstrap.ts`
- `src/core/tenancy/tenant-authority.ts`
- `src/core/execution/execution-context.ts`
- `src/core/membership/membership-authority.ts`
- `src/core/session/session-authority.ts`

Estos paths acreditan componentes presentes, no el cierre de todos los flujos. El TODO maestro mantiene el estado real y las brechas de seguridad, integración y verificación. Lite no importa ni ejecuta código de Cuore.

## 9. Gates

- Auditoría estática de cada requisito y de todas las rutas/consumidores conectados.
- Paridad contractual con Cuore, respetando las diferencias aprobadas.
- Build, typecheck, tests, pruebas adversariales, HTTP, navegador y despliegue solo con autorización expresa.
- No declarar cierre por documentación, mock, tipo huérfano o código no conectado.

La Fase 2 Lite no se cierra mientras haya requisitos comunes abiertos o evidencia de paridad pendiente.
