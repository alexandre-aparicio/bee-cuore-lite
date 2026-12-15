const configuredEdition = process.env.BEE_EDITION?.trim().toLowerCase();

if (configuredEdition && configuredEdition !== "lite") {
  throw new Error(
    `Bee Cuore Lite cannot start with BEE_EDITION="${configuredEdition}". The Lite runtime is single-tenant by installation.`
  );
}

process.env.BEE_EDITION = "lite";

await import("@bee/core/dist/index.js");
