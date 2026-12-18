# Matriz de paridad — Fase 2 (Bee Cuore V2 / Bee Cuore Lite)

> **Documento operativo de gobierno de Fase 2.** Este fichero existe de forma independiente en ambos repositorios. El contenido idéntico expresa el contrato y las diferencias aprobadas; no crea dependencias de código ni runtime.
>
> La evidencia detallada y el estado por requisito están en el [TODO maestro de Fase 2](./phase-2-master-checklist.md). Si una fila de esta matriz contradice el TODO o el código inspeccionado, debe corregirse en ambos documentos; nunca se presume paridad por similitud de archivos.

## 1. Reglas de paridad

1. Dos repositorios, dos implementaciones, dos runtimes y ciclos de release independientes.
2. La paridad se exige en contratos, invariantes de seguridad y comportamiento aplicable; no en código compartido.
3. Cuore V2 es multiorganización/multitenant. Una CustomerCompany puede poseer varios Tenants aislados y cada Tenant tiene su Owner.
4. Lite es standalone y monoinquilino: exactamente un Tenant por instalación; ese Tenant es su única organización conceptual y tiene un Owner.
5. Super Organization, Platform Identity, PlatformMembership y Control Plane son exclusivos de Cuore.
6. No existe una entidad Organization/CustomerCompany separada en Lite.
7. V1 permanece intacta. Fase 2 no migra, copia ni transforma datos de producción V1 a V2 o Lite.
8. Location física, sus authorities, memberships y transferencias siguen bloqueadas hasta aprobación explícita.
9. Edition Profile define topología estructural; no concede permisos, roles, licencias ni entitlements.
10. El estado funcional por requisito se mantiene únicamente en el TODO maestro. Esta matriz registra el contrato y las diferencias intencionales.

## 2. Matriz de topología y ownership

| Área | Bee Cuore V2 | Bee Cuore Lite | Clasificación |
|---|---|---|---|
| Repositorio y runtime | Implementación propia en `bee-cuore/v2` | Implementación propia en `bee-cuore-lite/main` | Independencia obligatoria |
| Edition Profile | Perfil `cuore`, resuelto en servidor | Perfil `lite`, resuelto en servidor | Contrato equivalente |
| Installation Identity | Identidad persistida por instalación | Identidad persistida por instalación | Contrato equivalente |
| Tenant cardinality | Varios Tenants por CustomerCompany/instalación SaaS | Exactamente un Tenant por instalación | Diferencia aprobada |
| Tenant Owner | Un Owner por Tenant | Un Owner para el único Tenant | Contrato equivalente con cardinalidad distinta |
| CustomerCompany | Existe y puede contener varios Tenants | No existe como entidad separada | Exclusivo de Cuore |
| Super Organization | Existe en Control Plane, fuera de Tenants cliente | No existe | Exclusivo de Cuore |
| Platform Identity / Membership | Autoridad global separada de Tenant Membership | No existe | Exclusivo de Cuore |
| Tenant Membership | Por principal y Tenant efectivo | Por principal y Tenant único | Contrato equivalente |
| Location | Modelo físico pendiente de aprobación | Modelo físico pendiente de aprobación | BLOQUEADO en ambas |
| Account / Credential | Owners separados para cuenta y secreto | Owners propios e independientes para cuenta y secreto | Contrato equivalente |
| Party / Relationships | Owners de identidad y relaciones separados | Owners Lite propios, sin duplicar en Account | Contrato equivalente |
| Session | Autoridad propia; scope Tenant o Platform según actor | Autoridad propia; scope Tenant | Contrato equivalente donde aplica |
| Execution Context | Tenant Context y Platform Context separados | Solo contexto de instalación/Tenant aplicable | Diferencia aprobada |
| Resolución pública | Hostname → Tenant/publication; fast path plataforma separado | Resolución local del único Tenant/publication | Contrato equivalente, topología distinta |
| Datos V1 | No se migran a V2 | No se importan ni transforman datos V1 como parte de esta fase | Exclusión explícita |

## 3. Contratos comunes de aceptación

| Dominio | Invariante común | Diferencia permitida |
|---|---|---|
| Installation | Identidad estable, persistida y no elegible por el cliente | Una instalación Lite frente a despliegues multi-tenant Cuore |
| Bootstrap | Idempotente, durable, protegido contra concurrencia/takeover y sin secretos en logs | Cuore provisiona Control Plane; Lite provisiona su Tenant y Owner |
| Account / Credential | Separación de perfil, credencial y estado; email normalizado único; scrypt versionado; cambio autenticado verifica password actual, usa compare-and-set y revoca sesiones; recuperación con token hasheado, caducidad, consumo único, límite y auditoría (entrega pendiente) | Cuore usa namespace global y estados enabled/disabled; Lite namespace local y estados active/disabled; ambas implementaciones son independientes |
| Authentication | Credenciales verificadas antes de emitir sesión; límites antiabuso | Adaptadores/proveedores pueden diferir, garantías no |
| Session | Token opaco, hash persistido, expiración y revocación verificadas por servidor | Platform sessions solo en Cuore |
| Membership | Tenant efectivo derivado de contexto confiable; estado y Owner protegidos | Cuore permite memberships en varios Tenants; Lite solo en uno |
| Roles | Rol no es un dato confiable del cliente; Owner no se elimina dejando Tenant sin Owner | Catálogo de roles no puede otorgar Platform privileges en Lite |
| Execution Context | Contexto autenticado emitido por autoridad confiable, inmutable y correlacionado | Platform scope solo en Cuore |
| Public Resolution | Hostname normalizado, lookup acotado y proyección pública; no ejecutar ACL privada en fast path | Lookup multi-tenant Cuore frente a único Tenant Lite |
| Audit | Acciones críticas atribuibles, correlacionadas y sin secretos | Eventos Platform exclusivos de Cuore |
| Recovery / MFA | Recuperación no puede convertirse en bypass de autenticación ni de ownership | MFA de plataforma solo en Cuore; MFA Tenant según contrato común |

## 4. Registro de diferencias aprobadas

| ID | Diferencia | Regla de aceptación |
|---|---|---|
| DIFF-01 | Cuore multi-tenant / Lite single-tenant | Lite rechaza un segundo Tenant en todos los canales de escritura. |
| DIFF-02 | CustomerCompany existe solo en Cuore | No crear Organization/CustomerCompany en Lite. |
| DIFF-03 | Super Organization y Platform Identity existen solo en Cuore | Nunca modelarlas como Tenant cliente ni simularlas en Lite. |
| DIFF-04 | Cambio de Tenant activo | Cuore valida Membership y autorización del Tenant destino; Lite no ofrece selector de Tenant. |
| DIFF-05 | Platform Context | Solo Cuore puede emitirlo mediante autoridad de plataforma. |
| DIFF-06 | Super Empresa pública | Se resuelve en registry de plataforma Cuore, nunca como Tenant ficticio; no aplica en Lite. |
| DIFF-07 | Location física | No se implementa en ninguna edición hasta aprobación explícita. |
| DIFF-08 | Migración V1 | No aplica: V1 permanece intacta y no hay migración de datos en Fase 2. |

## 5. Evidencia y cierre

- Baseline de código Cuore: `src/core/edition`, `src/core/installation`, `src/core/tenancy`, `src/core/execution`, `src/core/membership`, `src/core/session` y authorities de plataforma.
- Baseline de código Lite: sus propios directorios `src/core/edition`, `src/core/installation`, `src/core/tenancy`, `src/core/execution`, `src/core/membership`, `src/core/session`; no importa ni ejecuta el paquete de Cuore.
- Evidencia exacta por requisito, estados HECHO/PARCIAL/NO HECHO/NO VERIFICADO/BLOQUEADO/NO APLICA y documentación de ambos lados: [TODO maestro de Fase 2](./phase-2-master-checklist.md).
- No se declara paridad por tener contratos o documentos con SHA idéntico. Debe existir evidencia de implementación propia en cada repositorio.
- No se declara cierre de Fase 2 hasta que todos los requisitos aplicables estén cerrados en ambas ediciones y se hayan autorizado y completado sus gates de verificación.
