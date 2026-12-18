import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { MongoServerError, type Collection, type Db } from "mongodb";

const scrypt = promisify(scryptCallback);
const SCRYPT_OPTIONS = { N: 32768, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
const KEY_LENGTH = 64;

interface LitePasswordCredential {
  readonly _id: string;
  readonly accountId: string;
  readonly algorithm: "scrypt";
  readonly version: 1;
  readonly salt: string;
  readonly hash: string;
  readonly parameters: { readonly N: number; readonly r: number; readonly p: number };
  readonly createdAt: Date;
  readonly updatedAt?: Date;
}

interface PasswordRecoveryToken {
  readonly _id: string;
  readonly accountId: string;
  readonly tokenHash: string;
  readonly createdAt: Date;
  readonly expiresAt: Date;
  readonly consumedAt: Date | null;
}

interface PasswordRecoveryRateLimit {
  readonly _id: string;
  readonly accountId: string;
  readonly windowStart: Date;
  readonly count: number;
}

interface CredentialAuditEvent {
  readonly _id: string;
  readonly accountId: string;
  readonly event: "password_changed" | "recovery_requested" | "recovery_completed";
  readonly createdAt: Date;
}

/**
 * Owns password credential creation and verification for Lite accounts.
 * Account identity and account status remain owned by AccountAuthority.
 */
export class CredentialAuthority {
  private readonly credentials: Collection<LitePasswordCredential>;
  private readonly recoveryTokens: Collection<PasswordRecoveryToken>;
  private readonly auditEvents: Collection<CredentialAuditEvent>;
  private readonly recoveryRateLimits: Collection<PasswordRecoveryRateLimit>;

  constructor(db: Db) {
    this.credentials = db.collection<LitePasswordCredential>("lite_account_credentials");
    this.recoveryTokens = db.collection<PasswordRecoveryToken>("lite_password_recovery_tokens");
    this.auditEvents = db.collection<CredentialAuditEvent>("lite_credential_audit_events");
    this.recoveryRateLimits = db.collection<PasswordRecoveryRateLimit>("lite_password_recovery_rate_limits");
  }

  async ensureIndexes(): Promise<void> {
    await Promise.all([
      this.credentials.createIndex(
        { accountId: 1 },
        { unique: true, name: "uq_lite_credential_account" }
      ),
      this.recoveryTokens.createIndex(
        { tokenHash: 1 },
        { unique: true, name: "lite_password_recovery_tokens_hash_unique" }
      ),
      this.recoveryTokens.createIndex(
        { accountId: 1, createdAt: -1 },
        { name: "lite_password_recovery_tokens_account_created" }
      ),
      this.recoveryTokens.createIndex(
        { accountId: 1 },
        {
          unique: true,
          partialFilterExpression: { consumedAt: null },
          name: "lite_password_recovery_tokens_one_active_per_account"
        }
      ),
      this.auditEvents.createIndex(
        { accountId: 1, createdAt: -1 },
        { name: "lite_credential_audit_events_account_created" }
      ),
      this.recoveryRateLimits.createIndex(
        { windowStart: 1 },
        { expireAfterSeconds: 172800, name: "lite_password_recovery_rate_limits_ttl" }
      )
    ]);
  }

  private isSupportedCredential(credential: LitePasswordCredential): boolean {
    return credential.algorithm === "scrypt" &&
      credential.version === 1 &&
      credential.parameters?.N === SCRYPT_OPTIONS.N &&
      credential.parameters?.r === SCRYPT_OPTIONS.r &&
      credential.parameters?.p === SCRYPT_OPTIONS.p &&
      typeof credential.salt === "string" &&
      /^[a-f0-9]{32}$/i.test(credential.salt) &&
      typeof credential.hash === "string" &&
      /^[a-f0-9]{128}$/i.test(credential.hash);
  }

  async ensureInitialPassword(accountId: string, password: string): Promise<void> {
    if (!accountId.trim()) throw new Error("A valid account is required for initial credentials");
    if (password.length < 12 || password.length > 1024) {
      throw new Error("OWNER_PASSWORD must contain between 12 and 1024 characters");
    }

    const existing = await this.credentials.findOne({ accountId });
    if (existing) {
      if (!this.isSupportedCredential(existing)) {
        throw new Error("Existing Owner credential is malformed or unsupported; operator recovery is required");
      }
      return;
    }

    const salt = randomBytes(16).toString("hex");
    const derived = await scrypt(password, salt, KEY_LENGTH, SCRYPT_OPTIONS) as Buffer;
    const credential: LitePasswordCredential = {
      _id: randomUUID(),
      accountId,
      algorithm: "scrypt",
      version: 1,
      salt,
      hash: derived.toString("hex"),
      parameters: { N: SCRYPT_OPTIONS.N, r: SCRYPT_OPTIONS.r, p: SCRYPT_OPTIONS.p },
      createdAt: new Date()
    };
    try {
      await this.credentials.insertOne(credential);
    } catch (error) {
      if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
      const concurrent = await this.credentials.findOne({ accountId });
      if (!concurrent || !this.isSupportedCredential(concurrent)) {
        throw new Error("Concurrent Owner credential creation produced an invalid record");
      }
    }
  }


  /**
   * Replaces a password only after verifying the current credential.
   * The compare-and-set filter prevents concurrent changes from silently
   * overwriting one another.
   */
  async setPassword(accountId: string, currentPassword: string, newPassword: string): Promise<void> {
    if (!accountId.trim()) throw new Error("A valid account is required");
    if (newPassword.length < 12 || newPassword.length > 1024) {
      throw new Error("New password must contain between 12 and 1024 characters");
    }
    if (!(await this.verifyPassword(accountId, currentPassword))) {
      throw new Error("Current password is invalid");
    }
    if (await this.verifyPassword(accountId, newPassword)) {
      throw new Error("New password must differ from the current password");
    }
    const existing = await this.credentials.findOne({ accountId });
    if (!existing || !this.isSupportedCredential(existing)) {
      throw new Error("A supported current credential is required");
    }
    const salt = randomBytes(16).toString("hex");
    const derived = await scrypt(newPassword, salt, KEY_LENGTH, SCRYPT_OPTIONS) as Buffer;
    const result = await this.credentials.updateOne(
      { accountId, hash: existing.hash, salt: existing.salt, version: 1 },
      { $set: {
        algorithm: "scrypt",
        version: 1,
        salt,
        hash: derived.toString("hex"),
        parameters: { N: SCRYPT_OPTIONS.N, r: SCRYPT_OPTIONS.r, p: SCRYPT_OPTIONS.p },
        updatedAt: new Date()
      } }
    );
    if (result.modifiedCount !== 1) {
      throw new Error("Credential changed concurrently; authenticate again and retry");
    }
    await this.auditEvents.insertOne({
      _id: randomUUID(), accountId, event: "password_changed", createdAt: new Date()
    });
  }

  async hasCredential(accountId: string): Promise<boolean> {
    if (!accountId.trim()) return false;
    const credential = await this.credentials.findOne({ accountId });
    return credential !== null && this.isSupportedCredential(credential);
  }

  /**
   * Issues a 30-minute recovery token. Only the digest is stored; the raw
   * value must be delivered out-of-band and must never be logged or exposed
   * by a public API response.
   */
  async createRecoveryToken(accountId: string): Promise<string> {
    const id = typeof accountId === "string" ? accountId.trim() : "";
    if (!id) throw new Error("A valid account is required");
    const existingCredential = await this.credentials.findOne({ accountId: id });
    if (!existingCredential) throw new Error("No password credential is available for recovery");
    const now = new Date();
    const hourBucket = Math.floor(now.getTime() / (60 * 60 * 1000));
    const rateLimitId = `${id}:${hourBucket}`;
    try {
      await this.recoveryRateLimits.insertOne({
        _id: rateLimitId, accountId: id,
        windowStart: new Date(hourBucket * 60 * 60 * 1000), count: 1
      });
    } catch (error) {
      if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
      const incremented = await this.recoveryRateLimits.updateOne(
        { _id: rateLimitId, count: { $lt: 3 } },
        { $inc: { count: 1 } }
      );
      if (incremented.modifiedCount !== 1) throw new Error("Password recovery rate limit exceeded");
    }
    await this.recoveryTokens.updateMany(
      { accountId: id, consumedAt: null },
      { $set: { consumedAt: now } }
    );
    const token = randomBytes(32).toString("base64url");
    await this.recoveryTokens.insertOne({
      _id: randomUUID(),
      accountId: id,
      tokenHash: createHash("sha256").update(token).digest("hex"),
      createdAt: now,
      expiresAt: new Date(now.getTime() + 30 * 60 * 1000),
      consumedAt: null
    });
    await this.auditEvents.insertOne({
      _id: randomUUID(), accountId: id, event: "recovery_requested", createdAt: now
    });
    return token;
  }

  /** Consumes the token atomically; a token can change a password only once. */
  async resetPasswordWithRecoveryToken(token: string, newPassword: string): Promise<string | null> {
    if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
    if (typeof newPassword !== "string" || newPassword.length < 12 || newPassword.length > 1024) {
      throw new Error("New password must contain between 12 and 1024 characters");
    }
    const now = new Date();
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const recovery = await this.recoveryTokens.findOne({
      tokenHash, consumedAt: null, expiresAt: { $gt: now }
    });
    if (!recovery) return null;
    const consumed = await this.recoveryTokens.updateOne(
      { _id: recovery._id, tokenHash, consumedAt: null, expiresAt: { $gt: now } },
      { $set: { consumedAt: now } }
    );
    if (consumed.modifiedCount !== 1) return null;
    const salt = randomBytes(16).toString("hex");
    const derived = await scrypt(newPassword, salt, KEY_LENGTH, SCRYPT_OPTIONS) as Buffer;
    const changed = await this.credentials.updateOne(
      { accountId: recovery.accountId },
      { $set: {
        algorithm: "scrypt", version: 1, salt, hash: derived.toString("hex"),
        parameters: { N: SCRYPT_OPTIONS.N, r: SCRYPT_OPTIONS.r, p: SCRYPT_OPTIONS.p },
        updatedAt: now
      } }
    );
    if (changed.modifiedCount !== 1) return null;
    await this.recoveryTokens.updateMany(
      { accountId: recovery.accountId, consumedAt: null },
      { $set: { consumedAt: now } }
    );
    await this.auditEvents.insertOne({
      _id: randomUUID(), accountId: recovery.accountId, event: "recovery_completed", createdAt: now
    });
    return recovery.accountId;
  }

  async verifyPassword(accountId: string | null, password: string): Promise<boolean> {
    if (typeof password !== "string" || password.length < 1 || password.length > 1024) return false;
    const credential = accountId
      ? await this.credentials.findOne({ accountId })
      : null;
    if (!credential) {
      const dummyDerived = await scrypt(
        password,
        "bee-cuore-lite-invalid-account",
        KEY_LENGTH,
        SCRYPT_OPTIONS
      ) as Buffer;
      timingSafeEqual(dummyDerived, Buffer.alloc(KEY_LENGTH));
      return false;
    }

    if (!this.isSupportedCredential(credential)) return false;

    const derived = await scrypt(password, credential.salt, KEY_LENGTH, SCRYPT_OPTIONS) as Buffer;
    const expected = Buffer.from(credential.hash, "hex");
    return expected.length === derived.length && timingSafeEqual(expected, derived);
  }
}
