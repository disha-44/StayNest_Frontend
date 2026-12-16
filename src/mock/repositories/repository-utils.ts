import { runtimeMasters } from "@/mock/repositories/booking-inventory-store";
import type { VerifiedCallerContext } from "@/mock/repositories/tenant-context";
import type { EntityId } from "@/types/common";
import type {
  DynamicMasterOptionDto,
  MasterGroupType,
} from "@/types/entities";

/**
 * Shared Phase C Repository Utilities (Prompt 35).
 * Provides tenant- & actor-scoped idempotency, organization-scoped master queries,
 * and deep-snapshot atomic rollback across runtime mock stores.
 */

export class TenantIdempotencyCache<T> {
  private readonly cache = new Map<string, T>();

  private buildKey(
    caller: VerifiedCallerContext,
    operation: string,
    scopeId: string,
    rawKey: string,
  ): string {
    return `${caller.orgId}::${caller.userId}::${operation}::${scopeId || "org"}::${rawKey.trim()}`;
  }

  get(
    caller: VerifiedCallerContext,
    operation: string,
    scopeId: string,
    rawKey?: string,
  ): T | undefined {
    const cleaned = rawKey?.trim();
    if (!cleaned) return undefined;
    const hit = this.cache.get(this.buildKey(caller, operation, scopeId, cleaned));
    return hit === undefined ? undefined : structuredClone(hit);
  }

  set(
    caller: VerifiedCallerContext,
    operation: string,
    scopeId: string,
    rawKey: string | undefined,
    value: T,
  ): void {
    const cleaned = rawKey?.trim();
    if (!cleaned) return;
    this.cache.set(
      this.buildKey(caller, operation, scopeId, cleaned),
      structuredClone(value),
    );
  }
}

export function listOrgScopedMasters(
  orgId: EntityId,
  group?: MasterGroupType,
  onlyActive = true,
): DynamicMasterOptionDto[] {
  return runtimeMasters
    .filter((item) => {
      if (item.orgId !== orgId) return false;
      if (group && item.group !== group) return false;
      if (onlyActive && !item.isActive) return false;
      return true;
    })
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((item) => structuredClone(item));
}

export interface StoreSnapshotHandle {
  restore: () => void;
}

export function snapshotArrayStore<T>(target: T[]): StoreSnapshotHandle {
  const backup = structuredClone(target);
  return {
    restore: () => {
      target.splice(0, target.length, ...structuredClone(backup));
    },
  };
}

export function snapshotRecordStore<T extends Record<string, unknown>>(
  target: T,
): StoreSnapshotHandle {
  const backup = structuredClone(target);
  return {
    restore: () => {
      for (const key of Object.keys(target)) {
        delete target[key];
      }
      Object.assign(target, structuredClone(backup));
    },
  };
}

export function executeWithStoreRollback<T>(
  snapshots: StoreSnapshotHandle[],
  operation: () => T,
): T {
  try {
    return operation();
  } catch (error) {
    for (let i = snapshots.length - 1; i >= 0; i--) {
      snapshots[i]?.restore();
    }
    throw error;
  }
}
