"use client";

import { AdvancedTargetFloat } from "@/components/accounts/AdvancedTargetFloat";
import {
  ACCOUNTS_PAGE_COPY,
  CREATE_ACCOUNT_DIALOG_COPY,
} from "@/components/accounts/copy";
import { EDIT_ACCOUNT_DIALOG_COPY } from "@/components/accounts/EditAccountDialog.copy";
import { TargetFloatField } from "@/components/accounts/TargetFloatField";
import { Button } from "@/components/ui/button";
import {
  DialogBackdrop,
  DialogPopup,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { CASH_TIERS } from "@/lib/reconciliation/cash-tiers";

const TYPE_LABELS: Partial<Record<ReconciliationAccountTier, string>> =
  CREATE_ACCOUNT_DIALOG_COPY.typeOptions;

export interface EditAccountDialogViewProps {
  isSubmitting: boolean;
  name: string;
  nameError: string | undefined;
  onNameChange: (value: string) => void;
  onOpenChange: (open: boolean) => void;
  onSubmit: () => void;
  onTargetFloatChange: (value: string) => void;
  onTierChange: (value: ReconciliationAccountTier) => void;
  open: boolean;
  /** The account's current type, always offered. */
  savedTier: ReconciliationAccountTier;
  submitError: string | undefined;
  targetFloat: string;
  targetFloatError: string | undefined;
  tier: ReconciliationAccountTier;
}

export function EditAccountDialogView({
  isSubmitting,
  name,
  nameError,
  onNameChange,
  onOpenChange,
  onSubmit,
  onTargetFloatChange,
  onTierChange,
  open,
  savedTier,
  submitError,
  targetFloat,
  targetFloatError,
  tier,
}: EditAccountDialogViewProps) {
  const showTargetFloat =
    tier === ReconciliationAccountTier.Reserve ||
    tier === ReconciliationAccountTier.ShortTerm;
  // Investment is being retired, so only an account that has it can keep it.
  const tierOptions = Object.values(ReconciliationAccountTier).filter(
    (option) => CASH_TIERS.has(option) || option === savedTier,
  );

  return (
    <DialogRoot open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogBackdrop />
        <DialogPopup className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <DialogTitle>{EDIT_ACCOUNT_DIALOG_COPY.title}</DialogTitle>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit();
            }}
          >
            <div className="mt-4 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-account-name">
                  {EDIT_ACCOUNT_DIALOG_COPY.nameLabel}
                </Label>
                <Input
                  id="edit-account-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    onNameChange(e.target.value);
                  }}
                  placeholder={EDIT_ACCOUNT_DIALOG_COPY.namePlaceholder}
                  aria-invalid={nameError !== undefined}
                  aria-describedby={
                    nameError !== undefined
                      ? "edit-account-name-error"
                      : undefined
                  }
                />
                {nameError !== undefined && (
                  <p
                    id="edit-account-name-error"
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {nameError}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-account-type">
                  {CREATE_ACCOUNT_DIALOG_COPY.typeLabel}
                </Label>
                <Select
                  id="edit-account-type"
                  value={tier}
                  onChange={(e) => {
                    const selected = tierOptions[e.target.selectedIndex];
                    if (selected !== undefined) onTierChange(selected);
                  }}
                >
                  {tierOptions.map((option) => (
                    <option key={option} value={option}>
                      {TYPE_LABELS[option] ??
                        ACCOUNTS_PAGE_COPY.tierLabels[option]}
                    </option>
                  ))}
                </Select>
              </div>

              {showTargetFloat && (
                <TargetFloatField
                  error={targetFloatError}
                  id="edit-account-target-float"
                  onChange={onTargetFloatChange}
                  value={targetFloat}
                />
              )}
              {tier === ReconciliationAccountTier.LongTerm && (
                <AdvancedTargetFloat
                  error={targetFloatError}
                  id="edit-account-target-float"
                  onChange={onTargetFloatChange}
                  value={targetFloat}
                />
              )}
            </div>

            {submitError !== undefined && (
              <p role="alert" className="mt-2 text-sm text-destructive">
                {submitError}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => {
                  onOpenChange(false);
                }}
              >
                {EDIT_ACCOUNT_DIALOG_COPY.cancelButton}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting
                  ? EDIT_ACCOUNT_DIALOG_COPY.savingButton
                  : EDIT_ACCOUNT_DIALOG_COPY.submitButton}
              </Button>
            </div>
          </form>
        </DialogPopup>
      </DialogPortal>
    </DialogRoot>
  );
}
