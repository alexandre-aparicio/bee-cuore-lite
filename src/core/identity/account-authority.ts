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

  private sessionRevoker: ((accountId: string) => Promise<number>) | null = null;

  setSessionRevoker(revoke: (accountId: string) => Promise<number>): void {
    this.sessionRevoker = revoke;
  }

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
    if (typeof emailInput !== "string") throw new Error("OWNER_EMAIL must be a valid email address");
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

  async updateDisplayName(accountId: string, displayNameInput: string): Promise<LiteAccountRecord> {
    if (typeof accountId !== "string" || !accountId.trim()) {
      throw new Error("A valid account ID is required");
    }
    if (typeof displayNameInput !== "string") {
      throw new Error("A display name is required");
    }
    const displayName = displayNameInput.trim();
    if (!displayName || displayName.length > 120) {
      throw new Error("Display name must contain between 1 and 120 characters");
    }
    const result = await this.accounts.updateOne(
      { _id: accountId.trim(), status: "active" },
      { $set: { displayName, updatedAt: new Date() } }
    );
    if (result.matchedCount !== 1) {
      throw new Error("An active account was not found");
    }
    const account = await this.accounts.findOne({ _id: accountId.trim(), status: "active" });
    if (!account) throw new Error("Updated account could not be reloaded");
    return account;
  }

  async findManyByIds(accountIds: readonly string[]): Promise<LiteAccountRecord[]> {
    if (!Array.isArray(accountIds) || accountIds.length > 200) {
      throw new Error("Account lookup requires at most 200 account IDs");
    }
    const ids = [...new Set(accountIds.filter(
      (id): id is string => typeof id === "string" && id.trim().length > 0
    ).map(id => id.trim()))];
    if (ids.length === 0) return [];
    return this.accounts.find({ _id: { $in: ids } })
      .sort({ emailNormalized: 1, _id: 1 })
      .toArray();
  }

  async findEnabledByEmail(emailInput: string): Promise<LiteAccountRecord | null> {
    if (typeof emailInput !== "string") return null;
    const normalizedEmail = emailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 254) return null;
    return this.accounts.findOne({
      emailNormalized: normalizedEmail,
      status: "active"
    });
  }

  async isEnabled(accountId: string): Promise<boolean> {
    if (typeof accountId !== "string" || !accountId.trim()) return false;
    return (await this.accounts.findOne({
      _id: accountId.trim(),
      status: "active"
    })) !== null;
  }
  async setStatus(accountId: string, status: "active" | "disabled"): Promise<void> {
    if (typeof accountId !== "string" || !accountId.trim()) {
      throw new Error("A valid account ID is required");
    }
    if (status !== "active" && status !== "disabled") {
      throw new Error("Account status is invalid");
    }
    if (status === "disabled" && !this.sessionRevoker) {
      throw new Error("Session revocation must be connected before disabling an account");
    }
    const result = await this.accounts.updateOne(
      { _id: accountId.trim() },
      { $set: { status, updatedAt: new Date() } }
    );
    if (result.matchedCount !== 1) throw new Error("Account was not found");
    if (status === "disabled") await this.sessionRevoker!(accountId.trim());
  }

}
