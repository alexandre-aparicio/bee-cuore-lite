import { randomUUID } from "node:crypto";
import { MongoServerError, type Collection, type Db } from "mongodb";

interface InstallationRecord {
  readonly _id: "primary";
  readonly installationId: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/**
 * Persists one stable identity per database installation.
 *
 * BEE_INSTALLATION_ID is an optional deployment assertion, not a client input.
 * When supplied, it must match the identity already persisted in MongoDB.
 */
export class InstallationAuthority {
  private readonly installations: Collection<InstallationRecord>;

  constructor(
    db: Db,
    private readonly configuredInstallationId: string | null
  ) {
    if (configuredInstallationId !== null && !configuredInstallationId.trim()) {
      throw new Error("BEE_INSTALLATION_ID cannot be empty");
    }
    this.installations = db.collection<InstallationRecord>("core_installations");
  }

  async resolveInstallationId(): Promise<string> {
    const now = new Date();
    const candidate = this.configuredInstallationId?.trim() || randomUUID();

    try {
      await this.installations.updateOne(
        { _id: "primary" },
        {
          $setOnInsert: {
            installationId: candidate,
            createdAt: now,
            updatedAt: now
          }
        },
        { upsert: true }
      );
    } catch (error) {
      // Concurrent first starts can race on the canonical _id. The winner's
      // persisted value is authoritative; the read below resolves that race.
      if (!(error instanceof MongoServerError) || error.code !== 11000) {
        throw error;
      }
    }

    const record = await this.installations.findOne({ _id: "primary" });
    if (!record?.installationId) {
      throw new Error("Installation identity could not be initialized");
    }

    if (
      this.configuredInstallationId !== null &&
      record.installationId !== this.configuredInstallationId.trim()
    ) {
      throw new Error(
        "BEE_INSTALLATION_ID does not match the identity persisted for this database"
      );
    }

    return record.installationId;
  }
}
