import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import {
  deriveStockStatus,
  getInventoryUnitMeta,
  getStockOutPurposeLabel,
} from "@/lib/constants/inventory";
import {
  getTodayIsoDate,
  isValidCalendarIsoDate,
} from "@/lib/validations/public-search";
import {
  hydrateRuntimeStore,
  persistRuntimeInventory,
  runtimeInventoryItems,
  runtimeInventoryTransactions,
} from "@/mock/repositories/booking-inventory-store";
import type { IInventoryRepository } from "@/mock/repositories/interfaces";
import {
  executeWithStoreRollback,
  listOrgScopedMasters,
  snapshotArrayStore,
  TenantIdempotencyCache,
} from "@/mock/repositories/repository-utils";
import {
  requireOwnerOrStaffAccess,
  type VerifiedCallerContext,
} from "@/mock/repositories/tenant-context";
import type { ApiResponse, SupportedHttpErrorStatus } from "@/types/api";
import type {
  DynamicMasterOptionDto,
  OwnerInventoryItemDto,
  OwnerInventoryListResultDto,
  OwnerInventoryQueryParams,
  OwnerInventoryTransactionDto,
  PropertySummaryDto,
  RecordStockAdjustmentInput,
  RecordStockInInput,
  RecordStockOutInput,
  SaveOwnerInventoryItemInput,
} from "@/types/entities";

const itemMutationIdempotency =
  new TenantIdempotencyCache<OwnerInventoryItemDto>();
const transactionMutationIdempotency = new TenantIdempotencyCache<{
  item: OwnerInventoryItemDto;
  transaction: OwnerInventoryTransactionDto;
}>();

type InventoryAccessMode = "VIEW_OR_ISSUE" | "MANAGE_STOCK_OR_ITEMS";

function authorizeInventoryAccess(
  propertyId: string,
  mode: InventoryAccessMode,
):
  | {
      ok: true;
      caller: VerifiedCallerContext;
      property: PropertySummaryDto;
    }
  | { ok: false; status: SupportedHttpErrorStatus; message: string } {
  const allowedRoles =
    mode === "VIEW_OR_ISSUE"
      ? ([
          "ORG_OWNER",
          "ORG_ADMIN",
          "PROPERTY_MANAGER",
          "STOREKEEPER",
          "HOUSEKEEPING",
        ] as const)
      : ([
          "ORG_OWNER",
          "ORG_ADMIN",
          "PROPERTY_MANAGER",
          "STOREKEEPER",
        ] as const);

  const access = requireOwnerOrStaffAccess({
    propertyId,
    requiredPermission: "stock.issue",
    allowedRoles: [...allowedRoles],
  });
  if (!access.ok || !access.data.property) {
    return {
      ok: false,
      status: access.ok ? 403 : access.status,
      message: access.ok
        ? "Unable to verify authorized property context."
        : access.message,
    };
  }
  return {
    ok: true,
    caller: access.data.caller,
    property: access.data.property,
  };
}

function getActiveInventoryCategoryMasters(
  orgId: string,
): DynamicMasterOptionDto[] {
  return listOrgScopedMasters(orgId, "INVENTORY_CATEGORY", true);
}

function resolveAuthorizedInventoryItem(
  caller: VerifiedCallerContext,
  propertyId: string,
  itemId: string,
):
  | { ok: true; item: OwnerInventoryItemDto }
  | { ok: false; status: SupportedHttpErrorStatus; message: string } {
  const scoped = runtimeInventoryItems.find(
    (i) =>
      i.orgId === caller.orgId &&
      i.propertyId === propertyId &&
      i.id === itemId,
  );
  if (!scoped) {
    return {
      ok: false,
      status: 404,
      message: `Inventory item "${itemId}" was not found for this property.`,
    };
  }
  return { ok: true, item: scoped };
}

function cloneData<T>(value: T): T {
  return structuredClone(value);
}

function buildSuccess<T>(
  data: T,
  extraMeta?: Record<string, unknown>,
): ApiResponse<T> {
  return {
    success: true,
    data: cloneData(data),
    meta: {
      source: "mock",
      timestamp: new Date().toISOString(),
      ...extraMeta,
    },
    requestId: generateRequestId("INV"),
  };
}

function generateTransactionRef(orgId: string): string {
  const existingNums = runtimeInventoryTransactions
    .filter((tx) => tx.orgId === orgId)
    .map((tx) => {
      const match = tx.transactionRef.match(/MOV-\d{4}-(\d+)/);
      return match ? Number(match[1]) : 1000;
    })
    .filter((n) => !Number.isNaN(n));
  let candidate = existingNums.length > 0 ? Math.max(...existingNums) + 1 : 2007;
  let ref = `MOV-2026-${candidate}`;
  while (
    runtimeInventoryTransactions.some(
      (t) => t.orgId === orgId && t.transactionRef === ref,
    )
  ) {
    candidate += 1;
    ref = `MOV-2026-${candidate}`;
  }
  return ref;
}

function generateDefaultSku(orgId: string, property: PropertySummaryDto): string {
  const codeSegments = property.code
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter((seg) => seg.length > 0 && seg !== "SN" && !/^\d+$/.test(seg));
  const seg =
    codeSegments[0] ??
    (property.code.replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, 3) ||
      "INV");
  const prefix = `INV-${seg}-`;
  const nums = runtimeInventoryItems
    .filter((i) => i.orgId === orgId && i.sku.startsWith(prefix))
    .map((i) => {
      const m = i.sku.match(/(\d+)$/);
      return m ? Number(m[1]) : 0;
    });
  let nextNum = nums.length > 0 ? Math.max(...nums) + 1 : 1;
  let sku = `${prefix}${String(nextNum).padStart(3, "0")}`;
  while (
    runtimeInventoryItems.some(
      (i) =>
        i.orgId === orgId && i.sku.toLowerCase() === sku.toLowerCase(),
    )
  ) {
    nextNum += 1;
    sku = `${prefix}${String(nextNum).padStart(3, "0")}`;
  }
  return sku;
}

/**
 * Reconciles an item's stock balance and status strictly from the append-only
 * transaction ledger (`runtimeInventoryTransactions`). Zero independent stock
 * balances are maintained without ledger backing.
 */
function syncItemFromLedger(item: OwnerInventoryItemDto): OwnerInventoryItemDto {
  const txs = runtimeInventoryTransactions.filter(
    (t) =>
      t.orgId === item.orgId &&
      t.itemId === item.id &&
      t.propertyId === item.propertyId,
  );
  const ledgerBalance = txs.reduce((acc, tx) => acc + tx.quantityDelta, 0);
  const clampedBalance = Math.max(0, Number(ledgerBalance.toFixed(2)));
  item.currentStock = clampedBalance;
  item.stockStatus = deriveStockStatus(clampedBalance, item.reorderLevel);
  item.transactionCount = txs.length;
  item.hasMovements = txs.some(
    (t) => t.transactionType !== "OPENING" || t.quantityDelta > 0,
  );
  return item;
}

export class MockInventoryRepository implements IInventoryRepository {
  async listOwnerInventory(
    params: OwnerInventoryQueryParams,
  ): Promise<ApiResponse<OwnerInventoryListResultDto>> {
    hydrateRuntimeStore();

    const auth = authorizeInventoryAccess(params.propertyId, "VIEW_OR_ISSUE");
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, { message: auth.message }),
        requestId: generateRequestId("INV"),
      };
    }

    const { caller, property } = auth;
    const scopedItems = runtimeInventoryItems
      .filter(
        (i) => i.orgId === caller.orgId && i.propertyId === property.id,
      )
      .map(syncItemFromLedger);

    const activeItems = scopedItems.filter((i) => i.itemStatus === "ACTIVE");
    const costedActiveItems = activeItems.filter(
      (i) => i.unitCost !== undefined && i.unitCost >= 0,
    );
    const totalStockValue =
      costedActiveItems.length > 0
        ? costedActiveItems.reduce(
            (sum, i) => sum + i.currentStock * (i.unitCost ?? 0),
            0,
          )
        : null;

    const lowStockAlerts = activeItems
      .filter(
        (i) => i.stockStatus === "OUT_OF_STOCK" || i.stockStatus === "LOW_STOCK",
      )
      .sort((a, b) => {
        if (a.stockStatus !== b.stockStatus) {
          return a.stockStatus === "OUT_OF_STOCK" ? -1 : 1;
        }
        return a.currentStock - b.currentStock;
      });

    const summary = {
      property,
      totalItems: scopedItems.length,
      activeItemsCount: activeItems.length,
      lowStockCount: activeItems.filter((i) => i.stockStatus === "LOW_STOCK")
        .length,
      outOfStockCount: activeItems.filter(
        (i) => i.stockStatus === "OUT_OF_STOCK",
      ).length,
      totalStockValue,
      costedItemsCount: costedActiveItems.length,
    };

    let filtered = [...scopedItems];

    const search = params.search?.trim().toLowerCase();
    if (search) {
      filtered = filtered.filter(
        (i) =>
          i.name.toLowerCase().includes(search) ||
          i.sku.toLowerCase().includes(search) ||
          (i.supplierReference?.toLowerCase().includes(search) ?? false),
      );
    }

    if (params.categoryCode && params.categoryCode !== "ALL") {
      filtered = filtered.filter((i) => i.categoryCode === params.categoryCode);
    }

    if (params.stockStatus && params.stockStatus !== "ALL") {
      filtered = filtered.filter((i) => i.stockStatus === params.stockStatus);
    }

    if (params.itemStatus && params.itemStatus !== "ALL") {
      filtered = filtered.filter((i) => i.itemStatus === params.itemStatus);
    }

    const sort = params.sort ?? "name_asc";
    filtered.sort((a, b) => {
      if (sort === "name_desc") return b.name.localeCompare(a.name);
      if (sort === "stock_asc") return a.currentStock - b.currentStock;
      if (sort === "stock_desc") return b.currentStock - a.currentStock;
      if (sort === "updated_desc")
        return b.updatedAtIso.localeCompare(a.updatedAtIso);
      return a.name.localeCompare(b.name);
    });

    const pageSize = Math.max(1, Math.min(24, params.pageSize ?? 4));
    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const currentPage = Math.max(1, Math.min(totalPages, params.page ?? 1));
    const startIdx = (currentPage - 1) * pageSize;
    const paginated = filtered.slice(startIdx, startIdx + pageSize);

    // Property-scoped Stock Movement History with filters
    let scopedTransactions = runtimeInventoryTransactions.filter(
      (t) => t.orgId === caller.orgId && t.propertyId === property.id,
    );

    if (params.txItemId && params.txItemId !== "ALL") {
      scopedTransactions = scopedTransactions.filter(
        (t) => t.itemId === params.txItemId,
      );
    }
    if (params.txType && params.txType !== "ALL") {
      scopedTransactions = scopedTransactions.filter(
        (t) => t.transactionType === params.txType,
      );
    }
    const txFrom = params.txDateFrom?.trim();
    if (txFrom && isValidCalendarIsoDate(txFrom)) {
      scopedTransactions = scopedTransactions.filter(
        (t) => t.transactionDate >= txFrom,
      );
    }
    const txTo = params.txDateTo?.trim();
    if (txTo && isValidCalendarIsoDate(txTo)) {
      scopedTransactions = scopedTransactions.filter(
        (t) => t.transactionDate <= txTo,
      );
    }

    scopedTransactions.sort((a, b) => {
      const dateCmp = b.transactionDate.localeCompare(a.transactionDate);
      if (dateCmp !== 0) return dateCmp;
      return b.createdAtIso.localeCompare(a.createdAtIso);
    });

    const allPropertyItems = [...scopedItems].sort((a, b) =>
      a.name.localeCompare(b.name),
    );

    return {
      success: true,
      data: cloneData({
        items: paginated,
        lowStockAlerts,
        allPropertyItems,
        transactions: scopedTransactions,
        summary,
        categoryOptions: getActiveInventoryCategoryMasters(caller.orgId),
      }),
      meta: {
        source: "mock",
        timestamp: new Date().toISOString(),
        orgId: caller.orgId,
        propertyId: property.id,
        pagination: {
          page: currentPage,
          pageSize,
          totalItems,
          totalPages,
          hasNextPage: currentPage < totalPages,
          hasPrevPage: currentPage > 1,
        },
      },
      requestId: generateRequestId("INV"),
    };
  }

  async getOwnerInventoryItemById(
    propertyId: string,
    itemId: string,
  ): Promise<
    ApiResponse<{
      item: OwnerInventoryItemDto;
      transactions: OwnerInventoryTransactionDto[];
    }>
  > {
    hydrateRuntimeStore();

    const auth = authorizeInventoryAccess(propertyId, "VIEW_OR_ISSUE");
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, { message: auth.message }),
        requestId: generateRequestId("INV"),
      };
    }
    const { caller, property } = auth;

    const resolved = resolveAuthorizedInventoryItem(
      caller,
      property.id,
      itemId,
    );
    if (!resolved.ok) {
      return {
        success: false,
        error: createApiErrorDetail(resolved.status, {
          message: resolved.message,
        }),
        requestId: generateRequestId("INV"),
      };
    }
    const item = resolved.item;

    syncItemFromLedger(item);
    const transactions = runtimeInventoryTransactions
      .filter(
        (t) =>
          t.orgId === caller.orgId &&
          t.itemId === item.id &&
          t.propertyId === property.id,
      )
      .sort((a, b) => {
        const d = b.transactionDate.localeCompare(a.transactionDate);
        return d !== 0 ? d : b.createdAtIso.localeCompare(a.createdAtIso);
      });

    return buildSuccess(
      { item, transactions },
      { propertyId: property.id, orgId: caller.orgId },
    );
  }

  async saveOwnerInventoryItem(
    input: SaveOwnerInventoryItemInput,
  ): Promise<ApiResponse<OwnerInventoryItemDto>> {
    hydrateRuntimeStore();

    const auth = authorizeInventoryAccess(
      input.propertyId,
      "MANAGE_STOCK_OR_ITEMS",
    );
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, { message: auth.message }),
        requestId: generateRequestId("INV"),
      };
    }
    const { caller, property } = auth;
    const idempScope = `${property.id}:${input.id ?? "new"}`;

    if (input.idempotencyKey) {
      const cached = itemMutationIdempotency.get(
        caller,
        "saveOwnerInventoryItem",
        idempScope,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, {
          idempotentReplay: true,
          orgId: caller.orgId,
          propertyId: property.id,
        });
      }
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated inventory save error. Entered item details remain intact — please retry.",
        }),
        requestId: generateRequestId("INV"),
      };
    }

    const fieldErrors: Record<string, string[]> = {};
    const categoryMasters = getActiveInventoryCategoryMasters(caller.orgId);
    const matchedCategory = categoryMasters.find(
      (c) => c.code === input.categoryCode,
    );
    if (!matchedCategory) {
      fieldErrors.categoryCode = ["Select a valid inventory category."];
    }

    const name = input.name.trim();
    if (name.length < 2) {
      fieldErrors.name = ["Item name is required (at least 2 characters)."];
    }

    const rawSku =
      input.sku?.trim().toUpperCase() ||
      generateDefaultSku(caller.orgId, property);
    if (!/^[A-Z0-9-]{2,32}$/.test(rawSku)) {
      fieldErrors.sku = [
        "SKU must be 2–32 characters using letters, numbers, or hyphens.",
      ];
    }

    if (!Number.isFinite(input.reorderLevel) || input.reorderLevel < 0) {
      fieldErrors.reorderLevel = ["Reorder level cannot be negative."];
    }

    if (
      input.unitCost !== undefined &&
      (!Number.isFinite(input.unitCost) || input.unitCost < 0)
    ) {
      fieldErrors.unitCost = ["Unit cost cannot be negative."];
    }

    if (!input.id) {
      const opening = input.openingStock ?? 0;
      if (!Number.isFinite(opening) || opening < 0) {
        fieldErrors.openingStock = ["Opening stock quantity cannot be negative."];
      }
    }

    if (Object.keys(fieldErrors).length > 0 || !matchedCategory) {
      return {
        success: false,
        error: createApiErrorDetail(400, {
          message: "Please fix the highlighted inventory fields.",
          fieldErrors,
        }),
        requestId: generateRequestId("INV"),
      };
    }

    // SKU uniqueness is enforced within the caller's organization, allowing independent orgs to reuse SKUs.
    const duplicateSku = runtimeInventoryItems.find(
      (i) =>
        i.orgId === caller.orgId &&
        i.sku.toLowerCase() === rawSku.toLowerCase() &&
        i.id !== input.id,
    );
    if (duplicateSku) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `SKU "${rawSku}" is already assigned to "${duplicateSku.name}" (${duplicateSku.propertyName}).`,
          fieldErrors: {
            sku: [`SKU "${rawSku}" is already in use by ${duplicateSku.name}.`],
          },
        }),
        requestId: generateRequestId("INV"),
      };
    }

    const unitMeta = getInventoryUnitMeta(input.unitCode);
    const nowIso = new Date().toISOString();

    if (input.id) {
      const resolved = resolveAuthorizedInventoryItem(
        caller,
        property.id,
        input.id,
      );
      if (!resolved.ok) {
        return {
          success: false,
          error: createApiErrorDetail(resolved.status, {
            message: resolved.message,
          }),
          requestId: generateRequestId("INV"),
        };
      }
      const existing = resolved.item;

      syncItemFromLedger(existing);

      // Protect unit-of-measurement consistency once ledger has stock movements or non-zero opening stock
      if (existing.unitCode !== unitMeta.code && existing.hasMovements) {
        return {
          success: false,
          error: createApiErrorDetail(409, {
            message: `Unit of measurement cannot be changed from ${existing.unitLabel} once opening/movement transactions exist.`,
            fieldErrors: {
              unitCode: [
                `Unit is locked to ${existing.unitLabel} because stock history exists for this item.`,
              ],
            },
          }),
          requestId: generateRequestId("INV"),
        };
      }

      try {
        executeWithStoreRollback(
          [
            snapshotArrayStore(runtimeInventoryItems),
            snapshotArrayStore(runtimeInventoryTransactions),
          ],
          () => {
            // Ordinary item editing NEVER silently mutates currentStock or creates transactions.
            existing.name = name;
            existing.sku = rawSku;
            existing.categoryCode = matchedCategory.code;
            existing.categoryLabel = matchedCategory.label;
            existing.description = input.description?.trim() || undefined;
            existing.unitCode = unitMeta.code;
            existing.unitLabel = unitMeta.label;
            existing.unitShortLabel = unitMeta.shortLabel;
            existing.reorderLevel = Math.round(input.reorderLevel);
            existing.unitCost =
              input.unitCost !== undefined
                ? Math.round(input.unitCost)
                : undefined;
            existing.supplierReference =
              input.supplierReference?.trim() || undefined;
            existing.itemStatus = input.itemStatus ?? existing.itemStatus;
            existing.updatedAtIso = nowIso;

            syncItemFromLedger(existing);
            persistRuntimeInventory();
          },
        );
      } catch {
        return {
          success: false,
          error: createApiErrorDetail(500, {
            message:
              "Unable to save inventory item due to a persistence failure. Changes were rolled back.",
          }),
          requestId: generateRequestId("INV"),
        };
      }

      if (input.idempotencyKey) {
        itemMutationIdempotency.set(
          caller,
          "saveOwnerInventoryItem",
          idempScope,
          input.idempotencyKey,
          cloneData(existing),
        );
      }
      return buildSuccess(existing, {
        propertyId: property.id,
        orgId: caller.orgId,
      });
    }

    // Create new item + record OPENING ledger transaction atomically
    const openingStock = Math.round(input.openingStock ?? 0);
    const newItemId = `inv_${Date.now().toString(36)}_${runtimeInventoryItems.length + 1}`;
    const newItem: OwnerInventoryItemDto = {
      id: newItemId,
      sku: rawSku,
      orgId: caller.orgId,
      name,
      categoryCode: matchedCategory.code,
      categoryLabel: matchedCategory.label,
      description: input.description?.trim() || undefined,
      propertyId: property.id,
      propertyName: property.name,
      propertyCode: property.code,
      unitCode: unitMeta.code,
      unitLabel: unitMeta.label,
      unitShortLabel: unitMeta.shortLabel,
      currentStock: openingStock,
      reorderLevel: Math.round(input.reorderLevel),
      stockStatus: deriveStockStatus(openingStock, Math.round(input.reorderLevel)),
      unitCost:
        input.unitCost !== undefined ? Math.round(input.unitCost) : undefined,
      supplierReference: input.supplierReference?.trim() || undefined,
      itemStatus: input.itemStatus ?? "ACTIVE",
      transactionCount: 1,
      hasMovements: openingStock > 0,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      isDemoMock: true,
    };

    const openingTx: OwnerInventoryTransactionDto = {
      id: `tx_inv_${Date.now().toString(36)}_${runtimeInventoryTransactions.length + 1}`,
      transactionRef: generateTransactionRef(caller.orgId),
      orgId: caller.orgId,
      itemId: newItem.id,
      itemSku: newItem.sku,
      itemName: newItem.name,
      propertyId: property.id,
      unitCode: newItem.unitCode,
      unitShortLabel: newItem.unitShortLabel,
      transactionType: "OPENING",
      quantityDelta: openingStock,
      previousBalance: 0,
      resultingBalance: openingStock,
      transactionDate: getTodayIsoDate(),
      reason:
        openingStock > 0
          ? "Opening stock recorded on item creation"
          : "Item initialized with zero opening balance",
      supplierReference: newItem.supplierReference,
      actorLabel: caller.actorLabel,
      createdAtIso: nowIso,
      isDemoMock: true,
    };

    try {
      executeWithStoreRollback(
        [
          snapshotArrayStore(runtimeInventoryItems),
          snapshotArrayStore(runtimeInventoryTransactions),
        ],
        () => {
          runtimeInventoryItems.unshift(newItem);
          runtimeInventoryTransactions.unshift(openingTx);
          syncItemFromLedger(newItem);
          persistRuntimeInventory();
        },
      );
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to create inventory item due to a persistence failure. Changes were rolled back.",
        }),
        requestId: generateRequestId("INV"),
      };
    }

    if (input.idempotencyKey) {
      itemMutationIdempotency.set(
        caller,
        "saveOwnerInventoryItem",
        idempScope,
        input.idempotencyKey,
        cloneData(newItem),
      );
    }

    return buildSuccess(newItem, {
      propertyId: property.id,
      orgId: caller.orgId,
    });
  }

  async recordStockIn(
    input: RecordStockInInput,
  ): Promise<
    ApiResponse<{
      item: OwnerInventoryItemDto;
      transaction: OwnerInventoryTransactionDto;
    }>
  > {
    hydrateRuntimeStore();

    const auth = authorizeInventoryAccess(
      input.propertyId,
      "MANAGE_STOCK_OR_ITEMS",
    );
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, { message: auth.message }),
        requestId: generateRequestId("INV"),
      };
    }
    const { caller, property } = auth;
    const idempScope = `${property.id}:${input.itemId}`;

    if (input.idempotencyKey) {
      const cached = transactionMutationIdempotency.get(
        caller,
        "recordStockIn",
        idempScope,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, {
          idempotentReplay: true,
          orgId: caller.orgId,
          propertyId: property.id,
        });
      }
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated stock-in error. Entered values are preserved — please retry.",
        }),
        requestId: generateRequestId("INV"),
      };
    }

    const resolved = resolveAuthorizedInventoryItem(
      caller,
      property.id,
      input.itemId,
    );
    if (!resolved.ok) {
      return {
        success: false,
        error: createApiErrorDetail(resolved.status, {
          message: resolved.message,
        }),
        requestId: generateRequestId("INV"),
      };
    }
    const item = resolved.item;

    if (item.itemStatus !== "ACTIVE") {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `${item.name} (${item.sku}) is Inactive and cannot accept stock movements.`,
        }),
        requestId: generateRequestId("INV"),
      };
    }

    if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
      return {
        success: false,
        error: createApiErrorDetail(400, {
          message: "Stock-in quantity must be greater than zero.",
          fieldErrors: {
            quantity: ["Quantity must be greater than zero."],
          },
        }),
        requestId: generateRequestId("INV"),
      };
    }

    if (!isValidCalendarIsoDate(input.transactionDate.trim())) {
      return {
        success: false,
        error: createApiErrorDetail(400, {
          message: "Enter a valid transaction date (YYYY-MM-DD).",
          fieldErrors: {
            transactionDate: ["Enter a valid calendar date (YYYY-MM-DD)."],
          },
        }),
        requestId: generateRequestId("INV"),
      };
    }

    syncItemFromLedger(item);
    const qty = Math.round(input.quantity);
    const prevBalance = item.currentStock;
    const nextBalance = prevBalance + qty;
    const nowIso = new Date().toISOString();

    const tx: OwnerInventoryTransactionDto = {
      id: `tx_inv_${Date.now().toString(36)}_${runtimeInventoryTransactions.length + 1}`,
      transactionRef: generateTransactionRef(caller.orgId),
      orgId: caller.orgId,
      itemId: item.id,
      itemSku: item.sku,
      itemName: item.name,
      propertyId: item.propertyId,
      unitCode: item.unitCode,
      unitShortLabel: item.unitShortLabel,
      transactionType: "STOCK_IN",
      quantityDelta: qty,
      previousBalance: prevBalance,
      resultingBalance: nextBalance,
      transactionDate: input.transactionDate.trim(),
      referenceNo: input.referenceNo?.trim() || undefined,
      supplierReference:
        input.supplierReference?.trim() || item.supplierReference || undefined,
      notes: input.notes?.trim() || undefined,
      actorLabel: caller.actorLabel,
      createdAtIso: nowIso,
      isDemoMock: true,
    };

    try {
      executeWithStoreRollback(
        [
          snapshotArrayStore(runtimeInventoryItems),
          snapshotArrayStore(runtimeInventoryTransactions),
        ],
        () => {
          runtimeInventoryTransactions.unshift(tx);
          syncItemFromLedger(item);
          item.updatedAtIso = nowIso;
          persistRuntimeInventory();
        },
      );
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to record stock-in due to a persistence failure. Changes were rolled back.",
        }),
        requestId: generateRequestId("INV"),
      };
    }

    const payload = { item, transaction: tx };
    if (input.idempotencyKey) {
      transactionMutationIdempotency.set(
        caller,
        "recordStockIn",
        idempScope,
        input.idempotencyKey,
        cloneData(payload),
      );
    }

    return buildSuccess(payload, {
      propertyId: item.propertyId,
      orgId: caller.orgId,
    });
  }

  async recordStockOut(
    input: RecordStockOutInput,
  ): Promise<
    ApiResponse<{
      item: OwnerInventoryItemDto;
      transaction: OwnerInventoryTransactionDto;
    }>
  > {
    hydrateRuntimeStore();

    const auth = authorizeInventoryAccess(input.propertyId, "VIEW_OR_ISSUE");
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, { message: auth.message }),
        requestId: generateRequestId("INV"),
      };
    }
    const { caller, property } = auth;
    const idempScope = `${property.id}:${input.itemId}`;

    if (input.idempotencyKey) {
      const cached = transactionMutationIdempotency.get(
        caller,
        "recordStockOut",
        idempScope,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, {
          idempotentReplay: true,
          orgId: caller.orgId,
          propertyId: property.id,
        });
      }
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated stock-out error. Entered values are preserved — please retry.",
        }),
        requestId: generateRequestId("INV"),
      };
    }

    const resolved = resolveAuthorizedInventoryItem(
      caller,
      property.id,
      input.itemId,
    );
    if (!resolved.ok) {
      return {
        success: false,
        error: createApiErrorDetail(resolved.status, {
          message: resolved.message,
        }),
        requestId: generateRequestId("INV"),
      };
    }
    const item = resolved.item;

    if (item.itemStatus !== "ACTIVE") {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `${item.name} (${item.sku}) is Inactive and cannot issue stock.`,
        }),
        requestId: generateRequestId("INV"),
      };
    }

    if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
      return {
        success: false,
        error: createApiErrorDetail(400, {
          message: "Stock-out quantity must be greater than zero.",
          fieldErrors: {
            quantity: ["Quantity must be greater than zero."],
          },
        }),
        requestId: generateRequestId("INV"),
      };
    }

    if (!isValidCalendarIsoDate(input.transactionDate.trim())) {
      return {
        success: false,
        error: createApiErrorDetail(400, {
          message: "Enter a valid transaction date (YYYY-MM-DD).",
          fieldErrors: {
            transactionDate: ["Enter a valid calendar date (YYYY-MM-DD)."],
          },
        }),
        requestId: generateRequestId("INV"),
      };
    }

    syncItemFromLedger(item);
    const qty = Math.round(input.quantity);
    const prevBalance = item.currentStock;

    if (qty > prevBalance) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Cannot issue ${qty} ${item.unitShortLabel} of ${item.name}. Only ${prevBalance} ${item.unitShortLabel} available in stock.`,
          fieldErrors: {
            quantity: [
              `Requested ${qty} exceeds available stock (${prevBalance} ${item.unitShortLabel}).`,
            ],
          },
        }),
        requestId: generateRequestId("INV"),
      };
    }

    const nextBalance = prevBalance - qty;
    const nowIso = new Date().toISOString();
    const purposeLabel = getStockOutPurposeLabel(input.purposeCode);

    const tx: OwnerInventoryTransactionDto = {
      id: `tx_inv_${Date.now().toString(36)}_${runtimeInventoryTransactions.length + 1}`,
      transactionRef: generateTransactionRef(caller.orgId),
      orgId: caller.orgId,
      itemId: item.id,
      itemSku: item.sku,
      itemName: item.name,
      propertyId: item.propertyId,
      unitCode: item.unitCode,
      unitShortLabel: item.unitShortLabel,
      transactionType: "STOCK_OUT",
      quantityDelta: -qty,
      previousBalance: prevBalance,
      resultingBalance: nextBalance,
      transactionDate: input.transactionDate.trim(),
      purposeCode: input.purposeCode,
      purposeLabel,
      referenceNo: input.referenceNo?.trim() || undefined,
      notes: input.notes?.trim() || undefined,
      actorLabel: caller.actorLabel,
      createdAtIso: nowIso,
      isDemoMock: true,
    };

    try {
      executeWithStoreRollback(
        [
          snapshotArrayStore(runtimeInventoryItems),
          snapshotArrayStore(runtimeInventoryTransactions),
        ],
        () => {
          runtimeInventoryTransactions.unshift(tx);
          syncItemFromLedger(item);
          item.updatedAtIso = nowIso;
          persistRuntimeInventory();
        },
      );
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to record stock-out due to a persistence failure. Changes were rolled back.",
        }),
        requestId: generateRequestId("INV"),
      };
    }

    const payload = { item, transaction: tx };
    if (input.idempotencyKey) {
      transactionMutationIdempotency.set(
        caller,
        "recordStockOut",
        idempScope,
        input.idempotencyKey,
        cloneData(payload),
      );
    }

    return buildSuccess(payload, {
      propertyId: item.propertyId,
      orgId: caller.orgId,
    });
  }

  async recordStockAdjustment(
    input: RecordStockAdjustmentInput,
  ): Promise<
    ApiResponse<{
      item: OwnerInventoryItemDto;
      transaction: OwnerInventoryTransactionDto;
    }>
  > {
    hydrateRuntimeStore();

    const auth = authorizeInventoryAccess(
      input.propertyId,
      "MANAGE_STOCK_OR_ITEMS",
    );
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, { message: auth.message }),
        requestId: generateRequestId("INV"),
      };
    }
    const { caller, property } = auth;
    const idempScope = `${property.id}:${input.itemId}`;

    if (input.idempotencyKey) {
      const cached = transactionMutationIdempotency.get(
        caller,
        "recordStockAdjustment",
        idempScope,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, {
          idempotentReplay: true,
          orgId: caller.orgId,
          propertyId: property.id,
        });
      }
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated stock adjustment error. Entered details remain preserved — please retry.",
        }),
        requestId: generateRequestId("INV"),
      };
    }

    const resolved = resolveAuthorizedInventoryItem(
      caller,
      property.id,
      input.itemId,
    );
    if (!resolved.ok) {
      return {
        success: false,
        error: createApiErrorDetail(resolved.status, {
          message: resolved.message,
        }),
        requestId: generateRequestId("INV"),
      };
    }
    const item = resolved.item;

    if (item.itemStatus !== "ACTIVE") {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `${item.name} (${item.sku}) is Inactive and cannot record stock adjustments.`,
        }),
        requestId: generateRequestId("INV"),
      };
    }

    const reason = input.reason.trim();
    if (reason.length < 3) {
      return {
        success: false,
        error: createApiErrorDetail(400, {
          message: "An audit reason is required for stock adjustments.",
          fieldErrors: {
            reason: ["Provide a clear reason for this stock correction."],
          },
        }),
        requestId: generateRequestId("INV"),
      };
    }

    if (
      !Number.isFinite(input.correctedQuantity) ||
      input.correctedQuantity < 0
    ) {
      return {
        success: false,
        error: createApiErrorDetail(400, {
          message: "Corrected stock balance cannot be negative.",
          fieldErrors: {
            correctedQuantity: ["Final stock balance cannot be negative."],
          },
        }),
        requestId: generateRequestId("INV"),
      };
    }

    if (!isValidCalendarIsoDate(input.transactionDate.trim())) {
      return {
        success: false,
        error: createApiErrorDetail(400, {
          message: "Enter a valid adjustment date (YYYY-MM-DD).",
          fieldErrors: {
            transactionDate: ["Enter a valid calendar date (YYYY-MM-DD)."],
          },
        }),
        requestId: generateRequestId("INV"),
      };
    }

    syncItemFromLedger(item);
    const prevBalance = item.currentStock;
    const finalBalance = Math.round(input.correctedQuantity);
    const delta = finalBalance - prevBalance;

    if (delta === 0) {
      return {
        success: false,
        error: createApiErrorDetail(400, {
          message: `Corrected quantity already equals current stock (${prevBalance} ${item.unitShortLabel}).`,
          fieldErrors: {
            correctedQuantity: [
              `Enter a quantity different from the current balance (${prevBalance}).`,
            ],
          },
        }),
        requestId: generateRequestId("INV"),
      };
    }

    const nowIso = new Date().toISOString();
    const tx: OwnerInventoryTransactionDto = {
      id: `tx_inv_${Date.now().toString(36)}_${runtimeInventoryTransactions.length + 1}`,
      transactionRef: generateTransactionRef(caller.orgId),
      orgId: caller.orgId,
      itemId: item.id,
      itemSku: item.sku,
      itemName: item.name,
      propertyId: item.propertyId,
      unitCode: item.unitCode,
      unitShortLabel: item.unitShortLabel,
      transactionType: "ADJUSTMENT",
      quantityDelta: delta,
      previousBalance: prevBalance,
      resultingBalance: finalBalance,
      transactionDate: input.transactionDate.trim(),
      reason,
      notes: input.notes?.trim() || undefined,
      actorLabel: caller.actorLabel,
      createdAtIso: nowIso,
      isDemoMock: true,
    };

    try {
      executeWithStoreRollback(
        [
          snapshotArrayStore(runtimeInventoryItems),
          snapshotArrayStore(runtimeInventoryTransactions),
        ],
        () => {
          runtimeInventoryTransactions.unshift(tx);
          syncItemFromLedger(item);
          item.updatedAtIso = nowIso;
          persistRuntimeInventory();
        },
      );
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to record stock adjustment due to a persistence failure. Changes were rolled back.",
        }),
        requestId: generateRequestId("INV"),
      };
    }

    const payload = { item, transaction: tx };
    if (input.idempotencyKey) {
      transactionMutationIdempotency.set(
        caller,
        "recordStockAdjustment",
        idempScope,
        input.idempotencyKey,
        cloneData(payload),
      );
    }

    return buildSuccess(payload, {
      propertyId: item.propertyId,
      orgId: caller.orgId,
    });
  }
}
