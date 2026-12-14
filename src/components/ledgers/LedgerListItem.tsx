"use client";

import { MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import {
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogPopup,
  AlertDialogPortal,
  AlertDialogRoot,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Bar } from "@/components/ui/bar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenuItem,
  DropdownMenuPopup,
  DropdownMenuPortal,
  DropdownMenuPositioner,
  DropdownMenuRoot,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  currencyFormatter,
  dateFormatter,
  signedCurrencyFormatter,
} from "@/lib/formatters";
import type { Ledger, UpdateLedgerInput } from "@/lib/types";

import { LEDGER_LIST_ITEM_COPY, LEDGERS_PAGE_COPY } from "./copy";
import { EditLedgerDialog } from "./EditLedgerDialog";

export interface LedgerListItemViewProps {
  ledger: Ledger;
  /** Show the investment and cap usage cells. */
  showSplit?: boolean;
  onEdit: (id: string, data: UpdateLedgerInput) => Promise<void>;
  deleteDialogOpen: boolean;
  onDeleteDialogOpenChange: (open: boolean) => void;
  onDeleteMenuClick: () => void;
  onDeleteConfirm: () => void;
}

export function LedgerListItemView({
  ledger,
  showSplit = false,
  onEdit,
  deleteDialogOpen,
  onDeleteDialogOpenChange,
  onDeleteMenuClick,
  onDeleteConfirm,
}: LedgerListItemViewProps) {
  const totalBalance = ledger.cashBalance + ledger.investmentBalance;
  const capUsagePercent =
    ledger.cashCap != null && ledger.cashCap > 0
      ? (ledger.cashBalance / ledger.cashCap) * 100
      : 0;
  const activity = ledger.lastActivity;
  const activityAmount = activity
    ? signedCurrencyFormatter.format(activity.amount)
    : undefined;
  const activityDate = activity
    ? dateFormatter.format(activity.date)
    : undefined;

  return (
    <tr className="border-b last:border-b-0">
      <td className="w-[30%] px-4 py-3 font-medium">
        <Link href={`/ledgers/${ledger.id}`} className="hover:underline">
          {ledger.name}
        </Link>
      </td>
      <td className="px-4 py-3 text-right font-mono text-sm">
        {currencyFormatter.format(ledger.cashBalance)}
      </td>
      {showSplit && (
        <>
          <td className="px-4 py-3 text-right font-mono text-sm">
            {currencyFormatter.format(ledger.investmentBalance)}
          </td>
          <td className="w-[25%] px-4 py-3">
            {ledger.cashCap != null ? (
              <div className="flex items-center gap-2">
                <Bar
                  value={capUsagePercent}
                  className="max-w-24"
                  aria-label={LEDGERS_PAGE_COPY.capUsageBarLabel(ledger.name)}
                />
                <span className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                  {currencyFormatter.format(ledger.cashBalance)} /{" "}
                  {currencyFormatter.format(ledger.cashCap)}
                </span>
              </div>
            ) : (
              <span className="text-sm text-muted-foreground">
                {LEDGERS_PAGE_COPY.noCashCapLabel}
              </span>
            )}
          </td>
        </>
      )}
      <td className="px-4 py-3 text-right font-mono text-sm">
        {currencyFormatter.format(totalBalance)}
      </td>
      <td className="px-4 py-3 text-right text-sm" data-testid="goals-cell">
        {(ledger.goalsCount ?? 0) > 0
          ? ledger.goalsCount
          : LEDGER_LIST_ITEM_COPY.goalsNone}
      </td>
      <td
        className="px-4 py-3 text-right text-sm text-muted-foreground"
        aria-label={
          activityAmount && activityDate
            ? LEDGER_LIST_ITEM_COPY.activityAriaLabel(
                activityAmount,
                activityDate,
              )
            : LEDGER_LIST_ITEM_COPY.activityNoneAriaLabel
        }
      >
        {activityAmount && activityDate ? (
          <div className="flex flex-col items-end">
            <span className="font-mono text-foreground">{activityAmount}</span>
            <span className="whitespace-nowrap text-xs">{activityDate}</span>
          </div>
        ) : (
          LEDGER_LIST_ITEM_COPY.activityNone
        )}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center justify-end gap-2">
          <EditLedgerDialog
            ledgerId={ledger.id}
            initialName={ledger.name}
            initialCashCap={ledger.cashCap}
            onSave={onEdit}
          />
          <DropdownMenuRoot>
            <DropdownMenuTrigger
              aria-label={LEDGER_LIST_ITEM_COPY.overflowMenuLabel}
              className="inline-flex size-8 items-center justify-center rounded-md hover:bg-muted"
            >
              <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuPortal>
              <DropdownMenuPositioner align="end">
                <DropdownMenuPopup>
                  <DropdownMenuItem
                    className="text-destructive hover:bg-destructive/10 data-[highlighted]:bg-destructive/10"
                    onClick={onDeleteMenuClick}
                  >
                    {LEDGER_LIST_ITEM_COPY.deleteMenuLabel}
                  </DropdownMenuItem>
                </DropdownMenuPopup>
              </DropdownMenuPositioner>
            </DropdownMenuPortal>
          </DropdownMenuRoot>
          <AlertDialogRoot
            open={deleteDialogOpen}
            onOpenChange={onDeleteDialogOpenChange}
          >
            <AlertDialogPortal>
              <AlertDialogBackdrop />
              <AlertDialogPopup>
                <AlertDialogTitle>
                  {LEDGER_LIST_ITEM_COPY.deleteConfirmTitle}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {LEDGER_LIST_ITEM_COPY.deleteConfirmDescription}
                </AlertDialogDescription>
                <div className="mt-6 flex justify-end gap-3">
                  <AlertDialogClose>
                    {LEDGER_LIST_ITEM_COPY.deleteCancelButton}
                  </AlertDialogClose>
                  <Button variant="destructive" onClick={onDeleteConfirm}>
                    {LEDGER_LIST_ITEM_COPY.deleteConfirmButton}
                  </Button>
                </div>
              </AlertDialogPopup>
            </AlertDialogPortal>
          </AlertDialogRoot>
        </div>
      </td>
    </tr>
  );
}

interface LedgerListItemProps {
  ledger: Ledger;
  showSplit?: boolean;
  onEdit: (id: string, data: UpdateLedgerInput) => Promise<void>;
  onDelete: (id: string) => void;
}

export function LedgerListItem({
  ledger,
  showSplit = false,
  onEdit,
  onDelete,
}: LedgerListItemProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  function handleDeleteMenuClick() {
    setDeleteDialogOpen(true);
  }

  function handleDeleteConfirm() {
    setDeleteDialogOpen(false);
    onDelete(ledger.id);
  }

  return (
    <LedgerListItemView
      ledger={ledger}
      showSplit={showSplit}
      onEdit={onEdit}
      deleteDialogOpen={deleteDialogOpen}
      onDeleteDialogOpenChange={setDeleteDialogOpen}
      onDeleteMenuClick={handleDeleteMenuClick}
      onDeleteConfirm={handleDeleteConfirm}
    />
  );
}
