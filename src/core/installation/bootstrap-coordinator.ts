import { createHash, randomUUID } from "node:crypto";
import { MongoServerError, type Collection, type Db } from "mongodb";
import type { EditionId } from "../edition/edition-profile.js";

export type BootstrapState =
  | "not_started"
  | "in_progress"
  | "recovery_required"
  | "completed"
  | "failed_terminal";

export interface BootstrapRecord {
  readonly _id: string;
  readonly installationId: string;
  readonly edition: EditionId;
  readonly contractVersion: 1;
  readonly state: BootstrapState;
  readonly completedSteps: readonly string[];
  readonly subjectFingerprint?: string | null;
  readonly leaseOwner: string | null;
  readonly leaseUntil: Date | null;
  readonly fencingToken: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly completedAt: Date | null;
}

export interface BootstrapLease {
  readonly operationId: string;
  readonly owner: string;
  readonly fencingToken: number;
  readonly leaseUntil: Date;
}

export class BootstrapLeaseUnavailableError extends Error {
  readonly code = "BOOTSTRAP_LEASE_UNAVAILABLE";

  constructor() {
    super("Another bootstrap worker currently owns the installation lease");
    this.name = "BootstrapLeaseUnavailableError";
  }
}

/**
 * Shared durable coordinator primitive for Cuore and Lite.
 * It owns operation state and leases only; domain writes remain with their
 * authorities. It never accepts credentials, tenant IDs or roles from callers.
 */
export class BootstrapCoordinator {
  private readonly operations: Collection<BootstrapRecord>;

  constructor(
    db: Db,
    private readonly installationId: string,
    private readonly edition: EditionId
  ) {
    if (!installationId.trim()) throw new Error("A trusted installation ID is required");
    this.operations = db.collection<BootstrapRecord>("core_bootstrap_operations");
  }

  async ensureIndexes(): Promise<void> {
    await this.operations.createIndex(
      { installationId: 1, edition: 1, state: 1 },
      { name: "ix_bootstrap_installation_edition_state" }
    );
  }

  async getStatus(): Promise<BootstrapRecord | null> {
    return this.operations.findOne({ _id: this.operationId() });
  }

  async acquireLease(lifetimeSeconds = 60): Promise<BootstrapLease> {
    if (!Number.isInteger(lifetimeSeconds) || lifetimeSeconds < 15 || lifetimeSeconds > 300) {
      throw new Error("Bootstrap lease lifetime must be between 15 and 300 seconds");
    }

    const now = new Date();
    const operationId = this.operationId();
    const workerId = randomUUID();

    try {
      await this.operations.insertOne({
        _id: operationId,
        installationId: this.installationId,
        edition: this.edition,
        contractVersion: 1,
        state: "not_started",
        completedSteps: [],
        subjectFingerprint: null,
        leaseOwner: null,
        leaseUntil: null,
        fencingToken: 0,
        createdAt: now,
        updatedAt: now,
        completedAt: null
      });
    } catch (error) {
      if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
    }

    const result = await this.operations.updateOne(
      {
        _id: operationId,
        installationId: this.installationId,
        edition: this.edition,
        state: { $nin: ["completed", "failed_terminal"] },
        $or: [
          { leaseUntil: null },
          { leaseUntil: { $lte: now } }
        ]
      },
      {
        $set: {
          leaseOwner: workerId,
          leaseUntil: new Date(now.getTime() + lifetimeSeconds * 1000),
          state: "in_progress",
          updatedAt: now
        },
        $inc: { fencingToken: 1 }
      }
    );

    if (result.modifiedCount !== 1) throw new BootstrapLeaseUnavailableError();

    const record = await this.operations.findOne({
      _id: operationId,
      installationId: this.installationId,
      edition: this.edition,
      leaseOwner: workerId
    });
    if (!record?.leaseUntil) throw new BootstrapLeaseUnavailableError();

    return Object.freeze({
      operationId,
      owner: workerId,
      fencingToken: record.fencingToken,
      leaseUntil: record.leaseUntil
    });
  }

  async bindSubject(lease: BootstrapLease, subject: string): Promise<void> {
    if (typeof subject !== "string") throw new Error("A valid bootstrap subject is required");
    const normalized = subject.trim().toLowerCase();
    if (!normalized || normalized.length > 320) {
      throw new Error("A valid bootstrap subject is required");
    }
    const fingerprint = createHash("sha256")
      .update(this.installationId)
      .update(":installation-bootstrap:")
      .update(normalized)
      .digest("hex");
    const now = new Date();
    const current = await this.operations.findOne({
      _id: lease.operationId,
      installationId: this.installationId,
      edition: this.edition,
      leaseOwner: lease.owner,
      fencingToken: lease.fencingToken,
      leaseUntil: { $gt: now },
      state: "in_progress"
    });
    if (!current) throw new BootstrapLeaseUnavailableError();
    if (current.subjectFingerprint && current.subjectFingerprint !== fingerprint) {
      throw new Error("Initial bootstrap identity is already bound and cannot be changed");
    }
    if (current.subjectFingerprint === fingerprint) return;

    const result = await this.operations.updateOne(
      {
        _id: lease.operationId,
        installationId: this.installationId,
        edition: this.edition,
        leaseOwner: lease.owner,
        fencingToken: lease.fencingToken,
        leaseUntil: { $gt: new Date() },
        state: "in_progress",
        $or: [
          { subjectFingerprint: null },
          { subjectFingerprint: { $exists: false } }
        ]
      },
      { $set: { subjectFingerprint: fingerprint, updatedAt: new Date() } }
    );
    if (result.modifiedCount !== 1) {
      const latest = await this.operations.findOne({ _id: lease.operationId });
      if (latest?.subjectFingerprint !== fingerprint) {
        throw new Error("Initial bootstrap identity is already bound and cannot be changed");
      }
    }
  }

  async renewLease(lease: BootstrapLease, lifetimeSeconds = 60): Promise<BootstrapLease> {
    if (!Number.isInteger(lifetimeSeconds) || lifetimeSeconds < 15 || lifetimeSeconds > 300) {
      throw new Error("Bootstrap lease lifetime must be between 15 and 300 seconds");
    }
    const now = new Date();
    const leaseUntil = new Date(now.getTime() + lifetimeSeconds * 1000);
    const result = await this.operations.updateOne(
      {
        _id: lease.operationId,
        installationId: this.installationId,
        edition: this.edition,
        leaseOwner: lease.owner,
        fencingToken: lease.fencingToken,
        leaseUntil: { $gt: now },
        state: "in_progress"
      },
      { $set: { leaseUntil, updatedAt: now } }
    );
    if (result.modifiedCount !== 1) throw new BootstrapLeaseUnavailableError();
    return Object.freeze({ ...lease, leaseUntil });
  }

  async recordStep(lease: BootstrapLease, step: string): Promise<void> {
    if (typeof step !== "string") throw new Error("A valid bootstrap step is required");
    const normalized = step.trim();
    if (!normalized || normalized.length > 100) throw new Error("A valid bootstrap step is required");
    const result = await this.operations.updateOne(
      {
        _id: lease.operationId,
        installationId: this.installationId,
        edition: this.edition,
        leaseOwner: lease.owner,
        fencingToken: lease.fencingToken,
        leaseUntil: { $gt: new Date() },
        state: "in_progress"
      },
      {
        $addToSet: { completedSteps: normalized },
        $set: { updatedAt: new Date() }
      }
    );
    if (result.modifiedCount !== 1) throw new BootstrapLeaseUnavailableError();
  }

  async complete(lease: BootstrapLease, requiredSteps: readonly string[]): Promise<void> {
    if (!Array.isArray(requiredSteps) || requiredSteps.length === 0 ||
        requiredSteps.length > 100 ||
        requiredSteps.some(step => typeof step !== "string" || !step.trim() || step.trim().length > 100)) {
      throw new Error("At least one valid required bootstrap step must be declared");
    }
    const current = await this.operations.findOne({
      _id: lease.operationId,
      installationId: this.installationId,
      edition: this.edition,
      leaseOwner: lease.owner,
      fencingToken: lease.fencingToken,
      leaseUntil: { $gt: new Date() },
      state: "in_progress"
    });
    if (!current) throw new BootstrapLeaseUnavailableError();

    const completed = new Set(current.completedSteps);
    const missing = requiredSteps.filter(step => !completed.has(step));
    if (missing.length) {
      throw new Error(`Bootstrap cannot complete; required steps are missing: ${missing.join(", ")}`);
    }

    const now = new Date();
    const result = await this.operations.updateOne(
      {
        _id: lease.operationId,
        installationId: this.installationId,
        edition: this.edition,
        leaseOwner: lease.owner,
        fencingToken: lease.fencingToken,
        leaseUntil: { $gt: now },
        state: "in_progress"
      },
      {
        $set: {
          state: "completed",
          leaseOwner: null,
          leaseUntil: null,
          completedAt: now,
          updatedAt: now
        }
      }
    );
    if (result.modifiedCount !== 1) throw new BootstrapLeaseUnavailableError();
  }

  async releaseLease(lease: BootstrapLease, state: "recovery_required" | "failed_terminal" = "recovery_required"): Promise<void> {
    const now = new Date();
    const result = await this.operations.updateOne(
      {
        _id: lease.operationId,
        installationId: this.installationId,
        edition: this.edition,
        leaseOwner: lease.owner,
        fencingToken: lease.fencingToken,
        leaseUntil: { $gt: now },
        state: "in_progress"
      },
      {
        $set: {
          state,
          leaseOwner: null,
          leaseUntil: null,
          updatedAt: now
        }
      }
    );
    if (result.modifiedCount !== 1) throw new BootstrapLeaseUnavailableError();
  }

  private operationId(): string {
    return `${this.installationId}:installation-bootstrap`;
  }
}
