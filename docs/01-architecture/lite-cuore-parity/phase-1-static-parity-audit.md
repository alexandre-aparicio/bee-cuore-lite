# Fase 1 — auditoría estática de paridad contractual y funcional

- Fecha: 18-12-2026.
- Ramas auditadas: `bee-cuore:v2` y `bee-cuore-lite:main`.
- HEAD de partida: Cuore `34d328e5081cc2ad9ca35e34ebc40b9426727858`; Lite `c6d2137049d535ceef18665471a0b4b3a868d5d6`.
- Alcance: comparación estática del contrato neutral Bee UI/Template Runtime, registros, evidencias y diferencias aprobadas.
- Método: lectura de fuentes y SHA de archivos en GitHub. No se ejecutó el script de auditoría, ni builds, typechecks, tests, HTTP, navegador, Actions o despliegues.

## 1. Resultado de comparación de contratos

| Archivo | Resultado estático |
|---|---|
| `src/template-runtime/contracts/component.contract.ts` | Contenido idéntico en ambos repositorios. |
| `src/template-runtime/catalog/core-components.ts` | Contenido idéntico en ambos repositorios; catálogo neutral de 41 IDs. |
| `src/template-runtime/contracts/core-component-props.validator.ts` | Contenido idéntico en ambos repositorios. |
| `src/template-runtime/composition/composition-validator.ts` | Contenido idéntico en ambos repositorios. |
| `src/template-runtime/contracts/manifest.contract.ts` | Alineado en esta sincronización para incluir los mismos metadatos de registro y estados de lifecycle. |
| Registry de renderers | Implementaciones deliberadamente distintas: Angular en Cuore y SSR/HTML en Lite. Ambos se declaran contra el catálogo neutral de 41 IDs; no se comparten imports ni runtime. |

El catálogo declara 28 componentes con slots tipados. Las implementaciones mantienen sus respectivos renderers, bridge de eventos y materialización de slots. La diferencia Angular frente a SSR es una diferencia de implementación aprobada, no una divergencia del contrato público.

## 2. Cobertura funcional estática revisada

- CORE: bootstrap, contexto y separación de responsabilidades por edición.
- CTR/REG: manifest, catálogo, props, slots, bindings declarativos, intents, registry, lifecycle y recuperación.
- PKG/CSS: tres skins independientes, extensibilidad mediante paquete externo y CSS por Tenant/template.
- UI/CMP/SUR: 41 componentes neutrales, renderers propios por edición, composición, slots y superficies funcionales.
- QUA/SEC/PERF: accesibilidad/responsive estáticos, límites, aislamiento, fallback y determinismo por inspección de fuentes.
- Los estados y las evidencias por requisito permanecen en el TODO maestro de cada repositorio. Los dos TODO se han reconciliado para que la columna Cuore proceda de Cuore V2 y la columna Lite proceda de Lite main.

## 3. Diferencias aprobadas

Las diferencias de topología, identidad de plataforma, distribución comercial y renderer están registradas en [Diferencias aprobadas por edición](./phase-1-approved-edition-differences.md). No se consideran desviaciones de paridad.

## 4. Límites y pendientes

- Esta auditoría acredita estructura y contratos estáticos; no acredita comportamiento ejecutado.
- VER-01 a VER-09 permanecen pendientes de ejecución/evidencia según cada requisito. VER-10 queda **PARCIAL**: comparación contractual estática registrada; la equivalencia funcional en ejecución no se certifica sin las verificaciones dinámicas.
- Lite no contiene `package-lock.json` en la rama auditada. Por tanto, aunque Tailwind v4 está declarado y conectado en `package.json`, la reproducibilidad de la resolución de dependencias no queda acreditada. No se generó lockfile porque requeriría una operación de instalación/actualización de dependencias no autorizada.
- El script `scripts/audit-template-component-parity.mjs` existe en Lite y permite una comprobación estructural automatizada con una ruta local de Cuore. No se ejecutó.

## 5. Criterio de cierre

La paridad contractual estática del núcleo Bee UI queda documentada. La paridad funcional completa y la aceptación de Fase 1 no se declaran cerradas hasta ejecutar, con autorización, las verificaciones recogidas en VER y registrar su evidencia.

## 6. Corrección adicional de runtime (18-12-2026)

- La inspección detectó una aserción TypeScript `as HTMLLinkElement` en `assets/template-runtime/browser-runtime.js`, que es JavaScript nativo servido como módulo. Se sustituyó por acceso DOM estándar `current.sheet`; la sintaxis queda corregida estáticamente, sin ejecutar el navegador.
- Se incorporó instrumentación `bee:template-performance` y Performance Timeline para inicialización, selección y carga de CSS. Los eventos informan duración, resultado, cache hit, bytes cuando Resource Timing los expone y memoria de heap cuando el navegador ofrece `performance.memory`. No se han recogido mediciones reales.
- PERF-04 queda HECHO estáticamente por la secuencia SSR/CSS/commit atómico; la ausencia visual de flash sigue pendiente de prueba dinámica.
