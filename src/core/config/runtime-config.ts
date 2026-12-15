export interface RuntimeConfig {
  readonly host: string;
  readonly port: number;
  readonly mongoUri: string;
  readonly mongoDatabase: string;
  readonly logLevel: string;
  readonly edition: "cuore" | "lite";
  /** Optional deployment assertion; the canonical ID is persisted in MongoDB. */
  readonly installationId: string | null;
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

export function loadRuntimeConfig(env: NodeJS.ProcessEnv): RuntimeConfig {
  const edition = (env.BEE_EDITION ?? "cuore").trim().toLowerCase();
  if (edition !== "cuore" && edition !== "lite") {
    throw new Error("BEE_EDITION must be 'cuore' or 'lite'");
  }
  const installationId = env.BEE_INSTALLATION_ID?.trim() || null;
  return Object.freeze({
    host: env.HOST?.trim() || "0.0.0.0",
    port: integer(env, "PORT", 8080),
    mongoUri: required(env, "MONGODB_URI"),
    mongoDatabase: env.MONGODB_DATABASE?.trim() || "bee_core",
    logLevel: env.LOG_LEVEL?.trim() || "info",
    edition,
    installationId
  });
}
