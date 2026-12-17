import { createHash } from "node:crypto";
import { MongoServerError, type Collection, type Db } from "mongodb";

interface LoginRateLimitRecord {
  readonly ipHash: string;
  readonly count: number;
  readonly expiresAt: Date;
}

/** Distributed, installation-local IP login throttling with automatic TTL cleanup. */
export class LoginRateLimitAuthority {
  private readonly buckets: Collection<LoginRateLimitRecord>;

  constructor(db: Db) {
    this.buckets = db.collection<LoginRateLimitRecord>("lite_login_rate_limits");
  }

  async ensureIndexes(): Promise<void> {
    await Promise.all([
      this.buckets.createIndex(
        { ipHash: 1 },
        { unique: true, name: "uq_lite_login_rate_ip_hash" }
      ),
      this.buckets.createIndex(
        { expiresAt: 1 },
        { expireAfterSeconds: 0, name: "ttl_lite_login_rate_expiry" }
      )
    ]);
  }

  async recordAttempt(ipAddress: string, action: "login" | "password" = "login", now = new Date()): Promise<{ count: number; expiresAt: Date }> {
    if (typeof ipAddress !== "string" || !ipAddress.trim()) {
      throw new Error("A resolved client IP is required for login throttling");
    }
    const ipHash = createHash("sha256").update(`${action}:${ipAddress.trim()}`).digest("hex");
    const nextExpiry = new Date(now.getTime() + 15 * 60 * 1000);
    const activeWindow = { $gt: ["$expiresAt", now] };
    const update = [{
      $set: {
        count: {
          $cond: [
            activeWindow,
            { $min: [11, { $add: [{ $ifNull: ["$count", 0] }, 1] }] },
            1
          ]
        },
        expiresAt: { $cond: [activeWindow, "$expiresAt", nextExpiry] }
      }
    }];
    let record: LoginRateLimitRecord | null;
    try {
      record = await this.buckets.findOneAndUpdate(
        { ipHash },
        update,
        { upsert: true, returnDocument: "after" }
      );
    } catch (error) {
      if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
      // Another process created the first bucket concurrently; retry atomically.
      record = await this.buckets.findOneAndUpdate(
        { ipHash },
        update,
        { returnDocument: "after" }
      );
    }
    if (!record) throw new Error("Login throttling bucket could not be persisted");
    return { count: record.count, expiresAt: record.expiresAt };
  }

  async clear(ipAddress: string, action: "login" | "password" = "login"): Promise<void> {
    if (typeof ipAddress !== "string" || !ipAddress.trim()) return;
    const ipHash = createHash("sha256").update(`${action}:${ipAddress.trim()}`).digest("hex");
    await this.buckets.deleteOne({ ipHash });
  }
}
