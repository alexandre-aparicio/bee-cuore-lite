import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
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

/**
 * Owns password credential creation and verification for Lite accounts.
 * Account identity and account status remain owned by AccountAuthority.
 */
export class CredentialAuthority {
  private readonly credentials: Collection<LitePasswordCredential>;

  constructor(db: Db) {
    this.credentials = db.collection<LitePasswordCredential>("lite_account_credentials");
  }

  async ensureIndexes(): Promise<void> {
    await this.credentials.createIndex(
      { accountId: 1 },
      { unique: true, name: "uq_lite_credential_account" }
    );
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
  }

  async hasCredential(accountId: string): Promise<boolean> {
    if (!accountId.trim()) return false;
    const credential = await this.credentials.findOne({ accountId });
    return credential !== null && this.isSupportedCredential(credential);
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
