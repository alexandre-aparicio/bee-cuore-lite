# Fase 2 — Credential Authority y recuperación de contraseña

## Ownership y almacenamiento

Cada edición conserva una implementación y un namespace de credenciales independiente:

- **Cuore V2:** `account_credentials`, index único por `accountId`.
- **Lite:** `lite_account_credentials`, index único por `accountId`.

La cuenta no contiene password, salt ni hash. Credential Authority posee el material de autenticación y no devuelve hashes a sus consumidores. Ambas implementaciones usan scrypt v1, salt aleatoria de 16 bytes, parámetros explícitos y comparación constante.

## CRED-01 — Cambio autenticado

- **Cuore:** `POST /auth/password` resuelve la sesión desde Bearer/cookie, exige principal humano, valida same-origin para cookie, verifica la contraseña actual y cambia la credencial con compare-and-set sobre hash/salt/version. Rechaza reutilizar la contraseña actual y aplica longitud de 12–1024 caracteres. Después revoca todas las sesiones del principal y limpia la cookie de sesión si procede.
- **Lite:** mantiene `POST /auth/password` con las mismas reglas de sesión, verificación de contraseña actual, política de longitud, compare-and-set y revocación de todas las sesiones. La cookie se limpia cuando se usa ese transporte.
- El compare-and-set impide que dos cambios concurrentes sobrescriban silenciosamente la credencial.
- Los cambios correctos generan un evento de auditoría sin password, token, salt ni hash.

## CRED-02 — Primitivas de recuperación implementadas; entrega pendiente

Ambas Credential Authorities implementan la base de recuperación:

1. Token aleatorio de 256 bits, codificado base64url.
2. Persistencia exclusiva de SHA-256 del token; nunca se persiste el token bearer.
3. Caducidad de 30 minutos.
4. Un único token activo por cuenta: emitir otro consume los anteriores.
5. Límite atómico de tres solicitudes por cuenta y bucket horario UTC, con limpieza TTL del contador.
6. Consumo atómico mediante filtro que exige token no consumido y no caducado; el mismo token no puede completar dos resets concurrentes.
7. Tras completar el reset, se consumen los demás tokens pendientes de esa cuenta.
8. Auditoría durable de solicitud y finalización, sin secretos.
9. Política de password de 12–1024 caracteres.

Métodos disponibles en cada Credential Authority: `createRecoveryToken(accountId)` y `resetPasswordWithRecoveryToken(token, newPassword)`. El token en claro solo se devuelve al llamador interno de confianza para entregarlo por un canal externo.

**CRED-02 permanece PARCIAL**: los repositorios no contienen un proveedor de correo/transaccional ni configuración segura de entrega. No se ha añadido un endpoint público que devuelva el token, ni se ha conectado un transporte ficticio o que registre el secreto. Falta integrar un adaptador de entrega verificada, el endpoint de solicitud con respuesta anti-enumeración y el endpoint de confirmación que revoque todas las sesiones después del reset. No se considera seguro cerrar recuperación hasta conectar esos pasos.

## Diferencias de edición y paridad

Cuore y Lite no comparten runtime ni colección. Comparten garantías: separación Account/Credential, verificación de contraseña actual, compare-and-set, revocación de sesiones tras cambio autenticado, token de recuperación hasheado, caducidad, consumo único, rate limit y auditoría. Lite no incorpora Platform Identity ni recuperación de Super Admin.

## Evidencia y límites

- Código: `src/core/authentication/credential-authority.ts` y `src/core/authentication/authentication-routes.ts` en ambos repositorios.
- En Cuore el endpoint de cambio autenticado se ha añadido y conectado; en Lite se conserva el endpoint existente y se mejora el tracking de actualización.
- No se han ejecutado build, typecheck, tests, MongoDB, pruebas concurrentes, HTTP, navegador ni despliegues.
- La revisión es estática. Los gates de ejecución y la entrega real de correo siguen pendientes.
