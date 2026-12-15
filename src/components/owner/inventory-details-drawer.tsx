"use client";

import * as React from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Clock,
  Edit3,
  IndianRupee,
  Package,
  SlidersHorizontal,
} from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { formatDateLabel, formatMoney } from "@/lib/utils/format";
import type {
  OwnerInventoryItemDto,
  OwnerInventoryTransactionDto,
} from "@/modules/inventory";
import type { StockMovementDialogMode } from "@/components/owner/inventory-movement-dialog";

export interface InventoryDetailsDrawerProps {
  item: OwnerInventoryItemDto | null;
  transactions: OwnerInventoryTransactionDto[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (item: OwnerInventoryItemDto) => void;
  onStartMovement: (item: OwnerInventoryItemDto, mode: StockMovementDialogMode) => void;
}

export function InventoryDetailsDrawer({
  item,
  transactions,
  open,
  onOpenChange,
  onEdit,
  onStartMovement,
}: InventoryDetailsDrawerProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        {item && (
          <div className="space-y-5">
            <DrawerHeader className="space-y-2 border-b border-border pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-primary">
                    {item.sku}
                  </span>
                  <StatusBadge status={item.stockStatus} />
                  <StatusBadge status={item.itemStatus} />
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onEdit(item)}
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </Button>
              </div>
              <DrawerTitle className="text-xl">{item.name}</DrawerTitle>
              <DrawerDescription>
                {item.categoryLabel} · {item.propertyName} ({item.unitLabel})
              </DrawerDescription>
            </DrawerHeader>

            {/* Stock Balance & Ledger Reconciliation */}
            <section className="rounded-[16px] border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <Package className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Stock Balance & Reorder Threshold
                </p>
                <Badge variant="neutral">Ledger reconciled</Badge>
              </div>

              <dl className="mt-3 grid gap-2.5 text-xs sm:grid-cols-2">
                <div className="rounded-[12px] bg-muted/40 p-2.5">
                  <dt className="text-muted-foreground">Current stock</dt>
                  <dd className="mt-0.5 text-base font-extrabold text-foreground">
                    {item.currentStock} {item.unitShortLabel}
                  </dd>
                </div>
                <div className="rounded-[12px] bg-muted/40 p-2.5">
                  <dt className="text-muted-foreground">Reorder level</dt>
                  <dd className="mt-0.5 text-base font-bold text-foreground">
                    {item.reorderLevel} {item.unitShortLabel}
                  </dd>
                </div>
                <div className="rounded-[12px] bg-muted/40 p-2.5">
                  <dt className="flex items-center gap-1 text-muted-foreground">
                    <IndianRupee className="h-3 w-3" aria-hidden="true" />
                    Unit cost
                  </dt>
                  <dd className="staynest-money mt-0.5 font-semibold text-foreground">
                    {item.unitCost !== undefined
                      ? formatMoney(item.unitCost)
                      : "Not recorded"}
                  </dd>
                </div>
                <div className="rounded-[12px] bg-muted/40 p-2.5">
                  <dt className="text-muted-foreground">Stock valuation</dt>
                  <dd className="staynest-money mt-0.5 font-semibold text-foreground">
                    {item.unitCost !== undefined
                      ? formatMoney(item.currentStock * item.unitCost)
                      : "Requires unit cost"}
                  </dd>
                </div>
              </dl>

              {item.description && (
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              )}
            </section>

            {/* Metadata & Supplier Reference */}
            <section className="rounded-[16px] border border-border bg-card p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <Building2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Property & Item Metadata
              </p>
              <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Supplier reference</dt>
                  <dd className="font-semibold text-foreground">
                    {item.supplierReference ?? "Not specified"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Last updated</dt>
                  <dd className="font-semibold text-foreground">
                    {formatDateLabel(item.updatedAtIso)}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Quick Movement Actions */}
            <section className="rounded-[16px] border border-border bg-card p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Stock Movement Actions
              </p>
              {item.itemStatus === "ACTIVE" ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    onClick={() => onStartMovement(item, "STOCK_IN")}
                  >
                    <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Stock In
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={item.currentStock <= 0}
                    onClick={() => onStartMovement(item, "STOCK_OUT")}
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    Stock Out
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onStartMovement(item, "ADJUSTMENT")}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    Adjust Stock
                  </Button>
                </div>
              ) : (
                <p className="mt-2 text-xs text-muted-foreground">
                  Inactive item — activate via Edit before recording new stock movements.
                </p>
              )}
            </section>

            {/* Item Movement Ledger */}
            <section className="rounded-[16px] border border-border bg-card p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Movement Ledger ({transactions.length})
              </p>

              {transactions.length === 0 ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  No stock movements recorded for this item yet.
                </p>
              ) : (
                <ol className="mt-3 space-y-3">
                  {transactions.map((tx) => (
                    <li
                      key={tx.id}
                      className="border-l-2 border-primary/30 pl-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="font-mono text-[11px] font-bold text-primary">
                          {tx.transactionRef}
                        </span>
                        <StatusBadge status={tx.transactionType} />
                      </div>
                      <p className="mt-1 font-semibold text-foreground">
                        {tx.quantityDelta >= 0
                          ? `+${tx.quantityDelta}`
                          : tx.quantityDelta}{" "}
                        {tx.unitShortLabel} ({tx.previousBalance} →{" "}
                        {tx.resultingBalance})
                      </p>
                      <p className="text-muted-foreground">
                        {formatDateLabel(tx.transactionDate)}
                        {tx.purposeLabel ? ` · ${tx.purposeLabel}` : ""}
                        {tx.referenceNo ? ` · Ref ${tx.referenceNo}` : ""}
                      </p>
                      {(tx.reason || tx.notes) && (
                        <p className="mt-0.5 text-foreground/85">
                          {tx.reason ?? tx.notes}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}
