"use client";

import { AdvancedTargetFloat } from "@/components/accounts/AdvancedTargetFloat";
import { CREATE_ACCOUNT_DIALOG_COPY } from "@/components/accounts/copy";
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

// ReconciliationAccountTier is a string enum, so its values double as the
// <select> option values; this lookup narrows a raw option string back to the
// enum without an unsound `as` assertion. Only the cash tiers are offered:
// investment holdings are managed on /investments.
const TIERS_BY_VALUE: ReadonlyMap<string, ReconciliationAccountTier> = new Map(
  [...CASH_TIERS].map((tier) => [tier, tier]),
);

export interface CreateAccountDialogViewProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  onNameChange: (value: string) => void;
  accountType: ReconciliationAccountTier | undefined;
  onAccountTypeChange: (value: ReconciliationAccountTier) => void;
  targetFloat: string;
  onTargetFloatChange: (value: string) => void;
  nameError: string | undefined;
  accountTypeError: string | undefined;
  targetFloatError: string | undefined;
  submitError: string | undefined;
  onSubmit: () => void;
  isSubmitting: boolean;
}

export function CreateAccountDialogView({
  open,
  onOpenChange,
  name,
  onNameChange,
  accountType,
  onAccountTypeChange,
  targetFloat,
  onTargetFloatChange,
  nameError,
  accountTypeError,
  targetFloatError,
  submitError,
  onSubmit,
  isSubmitting,
}: CreateAccountDialogViewProps) {
  const showTargetFloat =
    accountType === ReconciliationAccountTier.Reserve ||
    accountType === ReconciliationAccountTier.ShortTerm;

  return (
    <DialogRoot open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogBackdrop />
        <DialogPopup className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <DialogTitle>{CREATE_ACCOUNT_DIALOG_COPY.title}</DialogTitle>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit();
            }}
          >
            <div className="mt-4 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="create-account-name">
                  {CREATE_ACCOUNT_DIALOG_COPY.nameLabel}
                </Label>
                <Input
                  id="create-account-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    onNameChange(e.target.value);
                  }}
                  placeholder={CREATE_ACCOUNT_DIALOG_COPY.namePlaceholder}
                  aria-invalid={nameError !== undefined}
                  aria-describedby={
                    nameError !== undefined
                      ? "create-account-name-error"
                      : undefined
                  }
                />
                {nameError !== undefined && (
                  <p
                    id="create-account-name-error"
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {nameError}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="create-account-type">
                  {CREATE_ACCOUNT_DIALOG_COPY.typeLabel}
                </Label>
                <Select
                  id="create-account-type"
                  value={accountType ?? ""}
                  onChange={(e) => {
                    const tier = TIERS_BY_VALUE.get(e.target.value);
                    if (tier !== undefined) {
                      onAccountTypeChange(tier);
                    }
                  }}
                  aria-invalid={accountTypeError !== undefined}
                  aria-describedby={
                    accountTypeError !== undefined
                      ? "create-account-type-error"
                      : undefined
                  }
                >
                  <option value="" disabled>
                    {CREATE_ACCOUNT_DIALOG_COPY.typePlaceholder}
                  </option>
                  <option value={ReconciliationAccountTier.LongTerm}>
                    {
                      CREATE_ACCOUNT_DIALOG_COPY.typeOptions[
                        ReconciliationAccountTier.LongTerm
                      ]
                    }
                  </option>
                  <option value={ReconciliationAccountTier.Reserve}>
                    {
                      CREATE_ACCOUNT_DIALOG_COPY.typeOptions[
                        ReconciliationAccountTier.Reserve
                      ]
                    }
                  </option>
                  <option value={ReconciliationAccountTier.ShortTerm}>
                    {
                      CREATE_ACCOUNT_DIALOG_COPY.typeOptions[
                        ReconciliationAccountTier.ShortTerm
                      ]
                    }
                  </option>
                </Select>
                {accountTypeError !== undefined && (
                  <p
                    id="create-account-type-error"
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {accountTypeError}
                  </p>
                )}
              </div>
              {showTargetFloat && (
                <TargetFloatField
                  error={targetFloatError}
                  id="create-account-target-float"
                  onChange={onTargetFloatChange}
                  value={targetFloat}
                />
              )}
              {accountType === ReconciliationAccountTier.LongTerm && (
                <AdvancedTargetFloat
                  error={targetFloatError}
                  id="create-account-target-float"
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
                {CREATE_ACCOUNT_DIALOG_COPY.cancelButton}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {CREATE_ACCOUNT_DIALOG_COPY.submitButton}
              </Button>
            </div>
          </form>
        </DialogPopup>
      </DialogPortal>
    </DialogRoot>
  );
}
