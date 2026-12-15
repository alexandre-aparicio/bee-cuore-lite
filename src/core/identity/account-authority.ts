import { randomUUID } from "node:crypto";
import { MongoServerError, type Collection, type Db } from "mongodb";

export interface LiteAccountRecord {
  readonly _id: string;
  readonly email: string;
  readonly emailNormalized: string;
  readonly displayName: string;
  readonly status: "active" | "disabled";
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/**
 * Owns installation-local account identity and account status.
 * Credential material and verification belong to CredentialAuthority.
 */
export class AccountAuthority {
  private readonly accounts: Collection<LiteAccountRecord>;

  constructor(db: Db) {
    this.accounts = db.collection<LiteAccountRecord>("lite_accounts");
  }

  async ensureIndexes(): Promise<void> {
    await this.accounts.createIndex(
      { emailNormalized: 1 },
      { unique: true, name: "uq_lite_account_email" }
    );
  }

  async ensureInitialOwner(emailInput: string): Promise<LiteAccountRecord> {
    const email = emailInput.trim();
    const emailNormalized = email.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNormalized) || email.length > 254) {
      throw new Error("OWNER_EMAIL must be a valid email address");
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
    return account;
  }

  async findEnabledByEmail(emailInput: string): Promise<LiteAccountRecord | null> {
    return this.accounts.findOne({
      emailNormalized: emailInput.trim().toLowerCase(),
      status: "active"
    });
  }

  async isEnabled(accountId: string): Promise<boolean> {
    if (!accountId.trim()) return false;
    return (await this.accounts.countDocuments({
      _id: accountId,
      status: "active"
    }, { limit: 1 })) === 1;
  }
}
