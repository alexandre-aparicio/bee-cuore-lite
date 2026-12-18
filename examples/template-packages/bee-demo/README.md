# Bee Demo — paquete de template externo

Paquete de demostración para comprobar extensibilidad de Bee Cuore Lite sin modificar Core. Solo contiene un manifest declarativo y CSS acotado; no incluye JavaScript, Angular ni assets ejecutables.

## Instalación en Bee Cuore Lite

Requiere sesión del Owner o Admin del único Tenant. Desde la raíz de este directorio:

```bash
jq -n --slurpfile manifest manifest.json --rawfile css styles.css '{manifest:$manifest[0],css:$css}' \
  | curl -fsS -X POST "$BEE_LITE_BASE_URL/tenant/template-packages" \
      -H 'Content-Type: application/json' --data-binary @-

curl -fsS -X PATCH "$BEE_LITE_BASE_URL/tenant/template-packages/bee-demo/1.0.0/status" \
  -H 'Content-Type: application/json' -d '{"status":"enabled"}'
```

Después aparecerá en el catálogo de templates de Lite y podrá seleccionarse desde la preferencia del Tenant. La instalación y el lifecycle permanecen dentro del repositorio Lite.

## Contrato

- ID nuevo: `bee-demo`, versión `1.0.0`.
- Único componente declarado: contrato canónico `bee-ui-page`.
- Layout: Dashboard.
- CSS restringido a `.bee-template-bee-demo`.
- No modifica el catálogo, registry, Core ni los renderers.
