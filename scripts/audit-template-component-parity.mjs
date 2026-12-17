import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (base, path) => readFile(resolve(base, path), "utf8");
const cuoreRoot = process.argv[2] ? resolve(process.argv[2]) : null;

const [catalog, props, registry, manifests] = await Promise.all([
  read(root, "src/template-runtime/catalog/core-components.ts"),
  read(root, "src/template-runtime/contracts/core-component-props.validator.ts"),
  read(root, "src/template-runtime/registry/template-registry.ts"),
  read(root, "src/template-runtime/registry/builtin-template-manifests.ts")
]);

const collect = (source, pattern) => [...source.matchAll(pattern)].map(match => match[1]);
const catalogIds = collect(catalog, /\bid:\s*"(bee-ui-[a-z0-9-]+)"/g);
const propRegistryIds = collect(props, /^\s*"(bee-ui-[a-z0-9-]+)":/gm);

function assertUnique(label, values) {
  if (new Set(values).size !== values.length) {
    throw new Error(`${label} contains duplicate component IDs`);
  }
}

function assertSameSet(label, expected, actual) {
  const expectedSet = new Set(expected);
  const actualSet = new Set(actual);
  const missing = [...expectedSet].filter(id => !actualSet.has(id));
  const unexpected = [...actualSet].filter(id => !expectedSet.has(id));
  if (missing.length || unexpected.length) {
    throw new Error(`${label} differs from canonical catalog; missing=[${missing.join(",")}], unexpected=[${unexpected.join(",")}]`);
  }
}

assertUnique("CORE_COMPONENT_CATALOG", catalogIds);
assertUnique("CORE_COMPONENT_PROP_KEYS", propRegistryIds);
if (catalogIds.length !== 41) {
  throw new Error(`Expected the audited 41-component Lite catalog, found ${catalogIds.length}`);
}
assertSameSet("CORE_COMPONENT_PROP_KEYS", catalogIds, propRegistryIds);

const manifestReferences = collect(manifests, /components:\s*CORE_COMPONENT_CATALOG/g);
if (manifestReferences.length !== 3) {
  throw new Error(`Expected all 3 built-in manifests to consume CORE_COMPONENT_CATALOG, found ${manifestReferences.length}`);
}
if (!registry.includes("new Map(CORE_COMPONENT_CATALOG.map(component => [component.id, component]))")
  || !registry.includes("validateCoreComponentProps(component.id, {})")) {
  throw new Error("TemplateRegistry is not validating components against the canonical catalog and prop registry");
}

console.log("Template component parity: PASS");
console.log(`Canonical components: ${catalogIds.length}`);
console.log(`Prop-schema registry: ${propRegistryIds.length} (exact set)`);
console.log(`Built-in manifests: ${manifestReferences.length} (all reference canonical catalog)`);
console.log("TemplateRegistry: canonical component lookup and prop-schema validation present");
if (cuoreRoot) {
  const [cuoreCatalog, cuoreProps] = await Promise.all([
    read(cuoreRoot, "apps/web/src/app/templates/engine/contracts/component.contract.ts").then(async contract => {
      // The canonical catalog is maintained separately from the contract type.
      return read(cuoreRoot, "apps/web/src/app/templates/engine/catalog/core-components.ts");
    }),
    read(cuoreRoot, "apps/web/src/app/templates/engine/contracts/core-component-props.validator.ts")
  ]);
  const cuoreCatalogIds = collect(cuoreCatalog, /\\bid:\\s*"(bee-ui-[a-z0-9-]+)"/g);
  const cuorePropIds = collect(cuoreProps, /^\\s*"(bee-ui-[a-z0-9-]+)":/gm);
  assertUnique("Cuore CORE_COMPONENT_CATALOG", cuoreCatalogIds);
  assertUnique("Cuore CORE_COMPONENT_PROP_KEYS", cuorePropIds);
  assertSameSet("Lite vs Cuore catalog", cuoreCatalogIds, catalogIds);
  assertSameSet("Lite vs Cuore prop registry", cuorePropIds, propRegistryIds);
  console.log("Cuore comparison: PASS (catalog and prop registry exact sets)");
}
console.log("Scope: structural contract parity only; this does not assert Angular/browser renderers or visual runtime integration.");
