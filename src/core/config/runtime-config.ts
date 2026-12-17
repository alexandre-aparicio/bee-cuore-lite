import { isIP } from "node:net";

export interface RuntimeConfig {
  readonly host: string;
  readonly port: number;
  readonly mongoUri: string;
  readonly mongoDatabase: string;
  readonly logLevel: string;
  readonly edition: "cuore" | "lite";
  /** Explicit IP/CIDR entries for reverse proxies allowed to set forwarded headers. */
  readonly trustedProxies: readonly string[];
  /** Optional deployment assertion; the canonical ID is persisted in MongoDB. */
  readonly installationId: string | null;
  readonly ownerEmail: string | null;
  readonly ownerPassword: string | null;
}

function required(env: NodeJS.ProcessEnv, key: string): string {
  const value = env[key]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

function integer(env: NodeJS.ProcessEnv, key: string, fallback: number): number {
  const raw = env[key]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    throw new Error(`Environment variable ${key} must be a valid TCP port`);
  }
  return value;
}

function trustedProxies(env: NodeJS.ProcessEnv): readonly string[] {
  const raw = env.BEE_TRUSTED_PROXIES?.trim();
  if (!raw) return Object.freeze([]);
  const entries = raw.split(",").map(value => value.trim());
  if (entries.length > 32 || entries.some(value => !value)) {
    throw new Error("BEE_TRUSTED_PROXIES must be a comma-separated list of at most 32 IP addresses or CIDRs");
  }
  for (const entry of entries) {
    const [address, prefix, extra] = entry.split("/");
    const version = isIP(address);
    const maxPrefix = version === 4 ? 32 : version === 6 ? 128 : 0;
    if (!version || extra !== undefined ||
        (prefix !== undefined && (!/^\d+$/.test(prefix) || Number(prefix) > maxPrefix))) {
      throw new Error(`Invalid trusted proxy entry in BEE_TRUSTED_PROXIES: ${entry}`);
    }
  }
  return Object.freeze([...new Set(entries)]);
}

export function loadRuntimeConfig(env: NodeJS.ProcessEnv): RuntimeConfig {
  const edition = (env.BEE_EDITION ?? "lite").trim().toLowerCase();
  if (edition !== "lite") {
    throw new Error("Bee Cuore Lite only supports BEE_EDITION='lite'");
  }
  const installationId = env.BEE_INSTALLATION_ID?.trim() || null;
  const ownerEmail = env.OWNER_EMAIL?.trim() || null;
  const ownerPassword = env.OWNER_PASSWORD || null;
  if (Boolean(ownerEmail) !== Boolean(ownerPassword)) {
    throw new Error("OWNER_EMAIL and OWNER_PASSWORD must be provided together");
  }
  return Object.freeze({
    host: env.HOST?.trim() || "0.0.0.0",
    port: integer(env, "PORT", 8080),
    mongoUri: required(env, "MONGODB_URI"),
    mongoDatabase: env.MONGODB_DATABASE?.trim() || "bee_core",
    logLevel: env.LOG_LEVEL?.trim() || "info",
    edition,
    trustedProxies: trustedProxies(env),
    installationId,
    ownerEmail,
    ownerPassword
  });
}
