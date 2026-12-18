# Fase 2 — Account Authority y ciclo de vida de cuenta

## Alcance común

`AccountAuthority` owns el perfil mínimo de la cuenta autenticable y su estado. `CredentialAuthority` owns los secretos y la verificación de credenciales. `SessionAuthority` owns emisión, resolución y revocación de sesiones. Ningún password, salt o hash se almacena en la cuenta.

Ambas implementaciones normalizan el email con trim + lowercase y aplican un índice único sobre `emailNormalized`. Los algoritmos de contraseña son locales a cada repositorio: scrypt versionado, salt aleatoria, parámetros explícitos y comparación de hash con `timingSafeEqual`. Lite no importa ni ejecuta código de Cuore.

## Diferencias de edición

- **Cuore V2:** `global_accounts`; estado `enabled | disabled`. La cuenta global puede actuar en varios Tenants aislados. Una cuenta disabled pierde acceso globalmente.
- **Lite:** `lite_accounts`; estado `active | disabled`. Namespace local de una instalación y un único Tenant. No hay Global Account cross-installation ni Platform Identity.

## Deshabilitación y sesiones

`AccountAuthority` no posee las sesiones. `SessionAuthority` registra su callback de revocación en el Account Authority al construirse. Por tanto, `setStatus(accountId, "disabled")`:

1. exige que el callback de revocación esté conectado;
2. persiste primero el estado disabled;
3. revoca todas las sesiones humanas del principal mediante `revokeForPrincipal`;
4. si la revocación falla, el estado disabled sigue bloqueando tanto la emisión como la resolución de sesiones.

`SessionAuthority.issue` comprueba que la cuenta está habilitada antes de crear la sesión y vuelve a comprobarlo después de persistirla. Esta segunda comprobación cierra la carrera en la que una cuenta se deshabilita durante la emisión. `SessionAuthority.resolve` vuelve a comprobar el estado de la cuenta y rechaza/revoca sesiones que ya no pueden autenticarse.

La reactivación de una cuenta no restaura sesiones anteriores: deben autenticarse de nuevo. El cambio de estado no altera memberships; la cuenta y la pertenencia al Tenant siguen siendo autoridades distintas.

## Evidencia de implementación

- `src/core/identity/account-authority.ts` — perfil, normalización, índice único, estado y callback obligatorio de revocación al deshabilitar.
- `src/core/authentication/credential-authority.ts` — hash scrypt versionado, salt aleatoria, comparación constante y credencial separada.
- `src/core/session/session-authority.ts` — callback de revocación, checks de cuenta en issue/resolve y revocación por principal.
- `src/index.ts` — construye Account Authority y Session Authority en el runtime antes de registrar rutas.

## Límites y verificación

- No se añade registro público, endpoint administrativo de deshabilitación, recuperación de contraseña, federación ni MFA por este bloque.
- No se cambia el modelo de Organizations, Tenants, Owners o Locations.
- El contrato de `setStatus` permite que un comando administrativo futuro deshabilite la cuenta con revocación automática; la autorización de ese comando pertenece a la capa de rutas/servicios y no se presume implementada.
- El código y la documentación se han inspeccionado estáticamente. No se han ejecutado build, typecheck, tests, MongoDB, concurrencia ni peticiones HTTP. La prueba operativa de la carrera de emisión y deshabilitación permanece NO VERIFICADA.
