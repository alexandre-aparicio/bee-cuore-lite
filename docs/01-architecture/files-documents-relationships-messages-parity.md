# Adopción Lite — ownership de Files, Documents, Relationships y Messages

La edición Lite adopta sin variantes los owners y contratos comunes definidos por Bee Cuore V2.

| Dominio | Owner único | Regla de consumo |
|---|---|---|
| Parties | Bee Identity | Bee Relationships, Bee Organizations y Documents usan Identity Contract. |
| Relationships | Bee Relationships | Lee Parties mediante Identity Contract; no consulta colecciones de Identity. |
| File metadata, bytes y storage accounting | Files | Módulos usan Files Storage/Metadata Contract; no acceden a paths ni colecciones. |
| Documents, folders y ACL documental | Documents | Usa Files para bytes; conserva autorización del recurso documental. |
| Conversations y messages | Messages | Resuelve Teams, memberships y users mediante contratos públicos. |
| Team membership | Teams | Messages consume Team Directory/Team Membership Contract. |
| Tenant membership | Membership Authority | Files y Messages consumen Membership Contract. |

## Reglas obligatorias para Lite

- La existencia de un Tenant único no autoriza a leer colecciones de otros owners.
- Files valida el actor/uploader mediante Membership Authority; no consulta la colección de memberships.
- Documents conserva ACL y autorización final de documentos; Files solo entrega bytes conforme a su contrato.
- Messages no consulta directamente users, memberships, teams ni team_members.
- Bee Relationships valida parties mediante Identity Contract.
- Cuotas de almacenamiento, reservas y reconciliación pertenecen a Files.
- Eventos de mensajes/notificaciones usan Event Delivery Runtime; sockets no son fuente de verdad.
- Query Runtime, Storage Contract, Bee MCP Runtime, Durable Job Runtime y Event Delivery Runtime son los mismos que en Bee Cuore.

## Diferencia de edición

Lite tiene exactamente un Tenant operativo por instalación y puede tener varias localizaciones dentro de él. Esto no altera owners, schemas, DTOs, APIs, Query Specifications ni políticas. La distribución instalable y los entitlements no conceden acceso a datos ni sustituyen ACL/membership.

## Estado de evidencia

La auditoría V1 encontró acceso directo cross-owner en Relationships, Files y Messages, y una separación de Files Storage Service correctamente iniciada en el entrypoint de Documents. Son hallazgos de la referencia V1 y reglas de migración, no evidencia de que Lite reproduzca estos problemas.

La conformidad de implementación Lite no está acreditada. El repositorio documental no basta para afirmar ausencia definitiva de código en otro repositorio.

Solo documentación y lectura estática; sin código funcional, tests, builds, migraciones, Actions ni workflows.
