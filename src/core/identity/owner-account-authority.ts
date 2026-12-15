import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { MongoServerError, type Collection, type Db } from "mongodb";

const scrypt = promisify(scryptCallback);
const SCRYPT_OPTIONS = { N: 32768, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
const KEY_LENGTH = 64;

interface LiteAccountRecord {
  readonly _id: string;
  readonly email: string;
  readonly emailNormalized: string;
  readonly displayName: string;
  readonly status: "active" | "disabled";
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

interface LitePasswordCredential {
  readonly _id: string;
  readonly accountId: string;
  readonly algorithm: "scrypt";
  readonly salt: string;
  readonly hash: string;
  readonly parameters: { readonly N: number; readonly r: number; readonly p: number };
  readonly createdAt: Date;
}

export class OwnerAccountAuthority {
  private readonly accounts: Collection<LiteAccountRecord>;
  private readonly credentials: Collection<LitePasswordCredential>;

  constructor(db: Db) {
    this.accounts = db.collection<LiteAccountRecord>("lite_accounts");
    this.credentials = db.collection<LitePasswordCredential>("lite_account_credentials");
  }

  async ensureIndexes(): Promise<void> {
    await Promise.all([
      this.accounts.createIndex({ emailNormalized: 1 }, { unique: true, name: "uq_lite_account_email" }),
      this.credentials.createIndex({ accountId: 1 }, { unique: true, name: "uq_lite_credential_account" })
    ]);
  }

  async ensureInitialOwner(emailInput: string, password: string): Promise<LiteAccountRecord> {
    const email = emailInput.trim();
    const emailNormalized = email.toLowerCase();
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(emailNormalized) || email.length > 254) {
      throw new Error("OWNER_EMAIL must be a valid email address");
    }
    if (password.length < 12 || password.length > 1024) {
      throw new Error("OWNER_PASSWORD must contain between 12 and 1024 characters");
    }

    let account = await this.accounts.findOne({ emailNormalized });
    if (!account) {
      const now = new Date();
      const candidate: LiteAccountRecord = {
        _id: randomUUID(),
        email,
        emailNormalized,
        displayName: "Owner",
        status: "active",
        createdAt: now,
        updatedAt: now
      };
      try {
        await this.accounts.insertOne(candidate);
        account = candidate;
      } catch (error) {
        if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
        account = await this.accounts.findOne({ emailNormalized });
      }
    }
    if (!account) throw new Error("Initial Owner account could not be created");
    if (account.status !== "active") {
      throw new Error("The configured Owner account already exists but is disabled");
    }

    const existingCredential = await this.credentials.findOne({ accountId: account._id });
    if (!existingCredential) {
      const salt = randomBytes(16).toString("hex");
      const derived = await scrypt(password, salt, KEY_LENGTH, SCRYPT_OPTIONS) as Buffer;
      const credential: LitePasswordCredential = {
        _id: randomUUID(),
        accountId: account._id,
        algorithm: "scrypt",
        salt,
        hash: derived.toString("hex"),
        parameters: { N: SCRYPT_OPTIONS.N, r: SCRYPT_OPTIONS.r, p: SCRYPT_OPTIONS.p },
        createdAt: new Date()
      };
      try {
        await this.credentials.insertOne(credential);
      } catch (error) {
        if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
      }
    }
    return account;
  }

  async verifyPassword(emailInput: string, password: string): Promise<LiteAccountRecord | null> {
    const emailNormalized = emailInput.trim().toLowerCase();
    const account = await this.accounts.findOne({ emailNormalized, status: "active" });
    const credential = account
      ? await this.credentials.findOne({ accountId: account._id })
      : null;
    if (!account || !credential) {
      const dummyDerived = await scrypt(
        password,
        "bee-cuore-lite-invalid-account",
        KEY_LENGTH,
        SCRYPT_OPTIONS
      ) as Buffer;
      timingSafeEqual(dummyDerived, Buffer.alloc(KEY_LENGTH));
      return null;
    }
    const derived = await scrypt(password, credential.salt, KEY_LENGTH, {
      N: credential.parameters.N,
      r: credential.parameters.r,
      p: credential.parameters.p,
      maxmem: 128 * 1024 * 1024
    }) as Buffer;
    const expected = Buffer.from(credential.hash, "hex");
    if (expected.length !== derived.length || !timingSafeEqual(expected, derived)) return null;
    return account;
  }
}
