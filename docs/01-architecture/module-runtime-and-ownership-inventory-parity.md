# Novena pasada — adopción Lite del inventario y fronteras de módulos

- Autoridad: Bee Cuore V2, fase Paridad arquitectónica.
- Perfil Lite: una instalación, un Tenant operativo y múltiples localizaciones dentro de ese Tenant.
- Tipo: adopción documental; no es evidencia de implementación.
- Fuera de alcance: código funcional, tests, builds, migraciones, Actions y workflows.

## Contrato adoptado

Lite adopta el inventario de módulos y las fronteras descritas en la [auditoría V2 de inventario y dependencias](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/module-runtime-and-ownership-inventory-audit.md).

Reglas obligatorias:

1. Bee Access posee sus access policies; Membership, Organizations y Platform Policy mantienen sus propios datos y exponen contratos.
2. Bee Personal Area posee preferencias y recursos de autoservicio propios; Accounts, Identity y Relationships siguen siendo sus owners.
3. Company Cloud Storage posee conexiones, OAuth state, selecciones e import records; Membership, Users y Files se consumen mediante contratos.
4. Google Maps mantiene el servicio de dominio; el adapter MCP publica tools únicamente mediante Tool Provider Contract y Bee MCP Runtime.
5. Mail posee cuentas y mensajes de correo; el contexto y persistencia utilizan contratos compartidos.
6. Native Modules no crea un lifecycle alternativo: se integra en Module Runtime.
7. Organizations legacy no se adopta como autoridad paralela a Bee Organizations. La consolidación debe resolverse mediante migración y ownership explícitos.
8. Platform Admin/Control Plane no existe como consola SaaS multi-tenant en Lite. Los servicios compartidos que consume mantienen los mismos contratos; Lite no simula Platform Context ni Super Organization.
9. Plugin Manifest Registry no debe mezclar catálogo estático, entitlement, disponibilidad efectiva y runtime registry.

## Contratos transversales

- Query Runtime único para toda persistencia, incluidos handlers, jobs, bulk y outbox/inbox.
- Bee MCP Runtime único para todos los providers/consumers; ningún módulo consume contratos internos de un provider/runtime legacy.
- Bee AI Providers único para catálogo, adapters, conexiones y secretos de IA.
- Durable Job Runtime y Event Delivery Runtime únicos.
- Opaque Reference Codec común; decodificar una referencia no autoriza.
- La autorización final permanece en el owner del recurso y el scope Tenant único se resuelve en servidor.

## Evidencia y límites

La auditoría V2 se apoya en el Git Tree de V1 `agente-dos` (`ec66e76eab3edb2ad9830150134f5247894a618b`) y en la inspección estática de entrypoints seleccionados. Identifica brechas legacy de ownership y MCP, pero no demuestra que Lite tenga esos defectos.

El repositorio Lite `main` inspeccionado contiene documentación, no fuentes de runtime reconocibles. Esto no demuestra ausencia de implementación en otro repositorio. La conformidad runtime Lite y la paridad implementada siguen sin acreditarse.

No se permite introducir variantes Lite de Query, MCP, Module, Job o Event Runtime.
