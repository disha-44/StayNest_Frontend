"use client";

import * as React from "react";
import {
  BedDouble,
  Building2,
  IndianRupee,
  Layers,
  Pencil,
  ShieldCheck,
  Snowflake,
  Users,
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
import { formatMoney } from "@/lib/utils/format";
import type { OwnerPhysicalRoomDto } from "@/types/entities";

export interface RoomDetailsDrawerProps {
  room: OwnerPhysicalRoomDto | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (room: OwnerPhysicalRoomDto) => void;
}

export function RoomDetailsDrawer({
  room,
  open,
  onOpenChange,
  onEdit,
}: RoomDetailsDrawerProps) {
  if (!room) return null;

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent side="right" className="w-[min(460px,95vw)]">
        <DrawerHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="lilac">
              <Building2 className="mr-1 h-3 w-3" aria-hidden="true" />
              {room.propertyName} ({room.propertyCode})
            </Badge>
            <StatusBadge status={room.listingStatus} />
          </div>
          <DrawerTitle className="mt-1 text-xl">
            {room.roomNo}
          </DrawerTitle>
          <DrawerDescription>
            {room.floorLabel} · Physical room inventory &amp; privacy-safe bed status summary
          </DrawerDescription>
        </DrawerHeader>

        <div className="space-y-5 pb-4">
          {/* Concept Separation: Room Category & Pricing */}
          <section className="rounded-[16px] border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <Layers className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Room Category &amp; Pricing
              </h3>
              <Badge variant="neutral">
                {room.occupancyMode === "EXCLUSIVE_ROOM" ? "Exclusive room" : "Per bed"}
              </Badge>
            </div>
            <p className="mt-2 text-sm font-bold text-foreground">
              {room.roomCategoryName}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-border/70 pt-3">
              <div>
                <p className="text-[11px] text-muted-foreground">Room rent reference</p>
                <p className="mt-0.5 flex items-center gap-1 staynest-money text-base font-extrabold text-foreground">
                  <IndianRupee className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  {formatMoney(room.monthlyRent).replace("₹", "")}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">Category base rate</p>
                <p className="mt-0.5 staynest-money text-sm font-semibold text-muted-foreground">
                  {formatMoney(room.categoryReferenceRent)} / mo
                </p>
              </div>
            </div>
          </section>

          {/* Physical Room Attributes */}
          <section className="rounded-[16px] border border-border bg-card p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Physical Room Specifications
            </h3>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-[12px] bg-muted/40 p-2.5">
                <dt className="text-muted-foreground">Room type</dt>
                <dd className="mt-1 font-semibold text-foreground">{room.roomTypeLabel}</dd>
              </div>
              <div className="rounded-[12px] bg-muted/40 p-2.5">
                <dt className="flex items-center gap-1 text-muted-foreground">
                  <Users className="h-3 w-3" aria-hidden="true" />
                  Sharing
                </dt>
                <dd className="mt-1 font-semibold text-foreground">{room.sharingLabel}</dd>
              </div>
              <div className="rounded-[12px] bg-muted/40 p-2.5">
                <dt className="flex items-center gap-1 text-muted-foreground">
                  <Snowflake className="h-3 w-3" aria-hidden="true" />
                  Cooling
                </dt>
                <dd className="mt-1 font-semibold text-foreground">{room.coolingLabel}</dd>
              </div>
              <div className="rounded-[12px] bg-muted/40 p-2.5">
                <dt className="flex items-center gap-1 text-muted-foreground">
                  <BedDouble className="h-3 w-3" aria-hidden="true" />
                  Capacity
                </dt>
                <dd className="mt-1 staynest-money font-semibold text-foreground">
                  {room.bedSummary.totalBeds}{" "}
                  {room.bedSummary.totalBeds === 1 ? "bed" : "beds"}
                </dd>
              </div>
            </dl>
            {room.description && (
              <p className="mt-3 border-t border-border/70 pt-3 text-xs leading-relaxed text-muted-foreground">
                {room.description}
              </p>
            )}
          </section>

          {/* Bed Summary & Privacy-Safe Bed Labels */}
          <section className="rounded-[16px] border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Bed Inventory Summary ({room.bedSummary.totalBeds})
              </h3>
              <span className="text-[11px] font-medium text-muted-foreground">
                Demo bed states
              </span>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-2 text-center">
              <div className="rounded-[10px] border border-border bg-muted/30 p-2">
                <p className="text-[10px] text-muted-foreground">Avail</p>
                <p className="staynest-money text-sm font-extrabold text-success">
                  {room.bedSummary.availableBeds}
                </p>
              </div>
              <div className="rounded-[10px] border border-border bg-muted/30 p-2">
                <p className="text-[10px] text-muted-foreground">Occup</p>
                <p className="staynest-money text-sm font-extrabold text-primary">
                  {room.bedSummary.occupiedBeds}
                </p>
              </div>
              <div className="rounded-[10px] border border-border bg-muted/30 p-2">
                <p className="text-[10px] text-muted-foreground">Held</p>
                <p className="staynest-money text-sm font-extrabold text-warning">
                  {room.bedSummary.heldBeds}
                </p>
              </div>
              <div className="rounded-[10px] border border-border bg-muted/30 p-2">
                <p className="text-[10px] text-muted-foreground">Block</p>
                <p className="staynest-money text-sm font-extrabold text-danger">
                  {room.bedSummary.blockedBeds}
                </p>
              </div>
            </div>

            <div className="mt-3 divide-y divide-border rounded-[12px] border border-border">
              {room.beds.map((bed) => (
                <div
                  key={bed.id}
                  className="flex items-center justify-between gap-2 px-3 py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {bed.bedLabel}{" "}
                      <span className="font-mono text-xs text-muted-foreground">
                        ({bed.bedCode})
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">{bed.bedTypeLabel}</p>
                  </div>
                  <StatusBadge status={bed.state} />
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-start gap-2 rounded-[12px] bg-secondary/40 p-3 text-[11px] leading-relaxed text-muted-foreground">
              <ShieldCheck
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>
                Privacy-safe bed status summary (demo data). Resident identities, phone
                numbers, documents, and occupancy rosters are excluded from room inventory.
              </span>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-3">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button
              onClick={() => {
                onOpenChange(false);
                onEdit(room);
              }}
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Edit Room
            </Button>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
