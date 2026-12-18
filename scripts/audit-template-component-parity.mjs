import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (base, path) => readFile(resolve(base, path), "utf8");
const cuoreRoot = process.argv[2] ? resolve(process.argv[2]) : null;

const paths = {
  catalog: "src/template-runtime/catalog/core-components.ts",
  manifestContract: "src/template-runtime/contracts/manifest.contract.ts",
  componentContract: "src/template-runtime/contracts/component.contract.ts",
  props: "src/template-runtime/contracts/core-component-props.validator.ts",
  compositionValidator: "src/template-runtime/composition/composition-validator.ts",
  registry: "src/template-runtime/registry/template-registry.ts",
  manifests: "src/template-runtime/registry/builtin-template-manifests.ts",
  liteRenderers: "src/template-runtime/rendering/core-ui-renderer.registry.ts",
  compositionRenderer: "src/template-runtime/rendering/composition-renderer.ts",
  cuoreRenderers: "apps/web/src/app/ui/registry/core-ui-component.registry.ts"
};

const [catalog, manifestContract, componentContract, props, compositionValidator, registry, manifests, liteRenderers, compositionRenderer] =
  await Promise.all([
    read(root, paths.catalog),
    read(root, paths.manifestContract),
    read(root, paths.componentContract),
    read(root, paths.props),
    read(root, paths.compositionValidator),
    read(root, paths.registry),
    read(root, paths.manifests),
    read(root, paths.liteRenderers),
    read(root, paths.compositionRenderer)
  ]);

const collect = (source, pattern) => [...source.matchAll(pattern)].map(match => match[1]);

function parsePropRegistry(source) {
  const entries = [...source.matchAll(/^\s*"(bee-ui-[a-z0-9-]+)":\s*\[([^\]]*)\]/gm)];
  return new Map(entries.map(([, id, body]) => [
    id,
    [...body.matchAll(/"([^"]+)"/g)].map(match => match[1])
  ]));
}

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
    throw new Error(`${label} differs; missing=[${missing.join(",")}], unexpected=[${unexpected.join(",")}]`);
  }
}

function assertSamePropContracts(label, expected, actual) {
  assertSameSet(`${label} component IDs`, [...expected.keys()], [...actual.keys()]);
  const differences = [];
  for (const [id, expectedProps] of expected) {
    const actualProps = actual.get(id) ?? [];
    if (JSON.stringify(expectedProps) !== JSON.stringify(actualProps)) {
      differences.push(`${id}: expected=[${expectedProps.join(",")}], actual=[${actualProps.join(",")}]`);
    }
  }
  if (differences.length) throw new Error(`${label} prop allowlists differ:\n${differences.join("\n")}`);
}

const catalogIds = collect(catalog, /\bid:\s*"(bee-ui-[a-z0-9-]+)"/g);
const propRegistry = parsePropRegistry(props);
const propRegistryIds = [...propRegistry.keys()];
const rendererIds = collect(liteRenderers, /\bid:\s*"(bee-ui-[a-z0-9-]+)"/g);

assertUnique("CORE_COMPONENT_CATALOG", catalogIds);
assertUnique("CORE_COMPONENT_PROP_KEYS", propRegistryIds);
assertUnique("Lite SSR renderer registry", rendererIds);
if (catalogIds.length !== 41) {
  throw new Error(`Expected the audited 41-component Lite catalog, found ${catalogIds.length}`);
}
assertSameSet("CORE_COMPONENT_PROP_KEYS", catalogIds, propRegistryIds);
assertSameSet("Lite SSR renderer registry", catalogIds, rendererIds);
const slotContractCount = (catalog.match(/slotContracts:/g) ?? []).length;
if (slotContractCount !== 28) throw new Error("Expected 28 typed slot contracts, found " + slotContractCount);
for (const fragment of [
  'node.componentId === "bee-ui-form-layout"',
  'node.componentId === "bee-ui-data-list"',
  "Array.isArray(props.tabs)",
  "props.pageCount ?? props.totalPages",
  "props.totalItems"
]) {
  if (!compositionRenderer.includes(fragment)) throw new Error("Lite SSR renderer is missing parity behavior: " + fragment);
}

const manifestReferences = collect(manifests, /components:\s*CORE_COMPONENT_CATALOG/g);
if (manifestReferences.length !== 3) {
  throw new Error(`Expected all 3 built-in manifests to consume CORE_COMPONENT_CATALOG, found ${manifestReferences.length}`);
}
if (!registry.includes("new Map(CORE_COMPONENT_CATALOG.map(component => [component.id, component]))")
  || !registry.includes("validateCoreComponentProps(component.id, {})")) {
  throw new Error("TemplateRegistry is not validating components against the canonical catalog and prop registry");
}
if (!componentContract.includes("readonly slotKey?: string")
  || !compositionValidator.includes("requires unique slotKey values for its keyed templates")) {
  throw new Error("Keyed template-slot contract or validation is missing");
}

console.log("Template component parity: PASS");
console.log(`Canonical components: ${catalogIds.length}`);
console.log(`Prop-schema registry: ${propRegistryIds.length} (exact set)`);
console.log(`Lite SSR renderers: ${rendererIds.length} (exact set)`);
console.log(`Built-in manifests: ${manifestReferences.length} (all reference canonical catalog)`);
console.log("TemplateRegistry: canonical component lookup and prop-schema validation present");
console.log("Typed slot contracts: " + slotContractCount);
console.log("SSR parity behaviors: keyed form-layout, itemTemplate data-list, tabs and pagination present");

if (cuoreRoot) {
  const [cuoreCatalog, cuoreManifestContract, cuoreContract, cuoreProps, cuoreValidator, cuoreRenderers] = await Promise.all([
    read(cuoreRoot, paths.catalog),
    read(cuoreRoot, paths.manifestContract),
    read(cuoreRoot, paths.componentContract),
    read(cuoreRoot, paths.props),
    read(cuoreRoot, paths.compositionValidator),
    read(cuoreRoot, paths.cuoreRenderers)
  ]);
  const cuoreCatalogIds = collect(cuoreCatalog, /\bid:\s*"(bee-ui-[a-z0-9-]+)"/g);
  const cuorePropRegistry = parsePropRegistry(cuoreProps);
  const cuoreRendererIds = collect(cuoreRenderers, /^\s*\["(bee-ui-[a-z0-9-]+)",/gm);

  assertUnique("Cuore CORE_COMPONENT_CATALOG", cuoreCatalogIds);
  assertUnique("Cuore CORE_COMPONENT_PROP_KEYS", [...cuorePropRegistry.keys()]);
  assertUnique("Cuore Angular renderer registry", cuoreRendererIds);
  assertSameSet("Lite vs Cuore catalog", cuoreCatalogIds, catalogIds);
  assertSamePropContracts("Lite vs Cuore", cuorePropRegistry, propRegistry);
  assertSameSet("Cuore Angular renderer registry", cuoreCatalogIds, cuoreRendererIds);
  if ((cuoreCatalog.match(/slotContracts:/g) ?? []).length !== slotContractCount) {
    throw new Error("Lite and Cuore typed slot-contract inventories differ");
  }

  if (cuoreCatalog !== catalog) throw new Error("Lite and Cuore canonical component catalogs are not byte-identical");
  if (cuoreManifestContract !== manifestContract) throw new Error("Lite and Cuore manifest contracts are not byte-identical");
  if (cuoreProps !== props) throw new Error("Lite and Cuore public prop validators are not byte-identical");
  if (cuoreContract !== componentContract) throw new Error("Lite and Cuore component composition contracts are not byte-identical");
  if (cuoreValidator !== compositionValidator) throw new Error("Lite and Cuore composition validators are not byte-identical");

  console.log("Cuore comparison: PASS (manifest/component contracts, catalog, composition validator, prop validator, allowlists and renderer IDs)");
}
console.log("Scope: static structural parity only; this does not assert builds, Angular/SSR runtime execution, browser behavior or visual fidelity.");
