"use client";

import { useState } from "react";

import { CREATE_ANNUITY_DIALOG_COPY } from "@/components/annuities/copy";
import { CreateAnnuityDialogView } from "@/components/annuities/CreateAnnuityDialog/CreateAnnuityDialogView";
import { AnnuityMode } from "@/components/annuities/types";
import { calculateMonthlyPayment } from "@/lib/annuity-math";
import { AnnuityMonthlyMode } from "@/lib/firebase/schema/annuities";

export interface CreateAnnuityInput {
  annualRatePercent: number | undefined;
  durationMonths: number | undefined;
  monthlyAmount: number;
  monthlyMode: AnnuityMonthlyMode;
  name: string;
  presentValue: number | undefined;
}

export interface CreateAnnuityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: CreateAnnuityInput) => Promise<void>;
}

export function CreateAnnuityDialog({
  open,
  onOpenChange,
  onSubmit,
}: CreateAnnuityDialogProps) {
  const [mode, setMode] = useState(AnnuityMode.Flat);
  const [name, setName] = useState("");
  const [monthlyAmount, setMonthlyAmount] = useState("");
  const [presentValue, setPresentValue] = useState("");
  const [annualRate, setAnnualRate] = useState("");
  const [durationMonths, setDurationMonths] = useState("");

  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [monthlyAmountError, setMonthlyAmountError] = useState<
    string | undefined
  >(undefined);
  const [presentValueError, setPresentValueError] = useState<
    string | undefined
  >(undefined);
  const [annualRateError, setAnnualRateError] = useState<string | undefined>(
    undefined,
  );
  const [durationMonthsError, setDurationMonthsError] = useState<
    string | undefined
  >(undefined);
  const [submitError, setSubmitError] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Compute live preview for PV mode
  const pvNum = parseFloat(presentValue);
  const rateNum = parseFloat(annualRate);
  // Blank means no end date.
  const durationText = durationMonths.trim();
  const durNum = durationText === "" ? undefined : Number(durationText);
  const isDurationValid =
    durNum === undefined ||
    (/^\d+$/.test(durationText) && Number.isSafeInteger(durNum) && durNum > 0);
  const monthlyPreview =
    mode === AnnuityMode.PV &&
    presentValue.trim() !== "" &&
    annualRate.trim() !== "" &&
    !isNaN(pvNum) &&
    pvNum > 0 &&
    !isNaN(rateNum) &&
    rateNum > 0 &&
    isDurationValid
      ? calculateMonthlyPayment({
          presentValue: pvNum,
          annualRatePercent: rateNum,
          durationMonths: durNum,
        })
      : undefined;

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isSubmitting) return;
    if (!nextOpen) {
      setMode(AnnuityMode.Flat);
      setName("");
      setMonthlyAmount("");
      setPresentValue("");
      setAnnualRate("");
      setDurationMonths("");
      setNameError(undefined);
      setMonthlyAmountError(undefined);
      setPresentValueError(undefined);
      setAnnualRateError(undefined);
      setDurationMonthsError(undefined);
      setSubmitError(undefined);
    }
    onOpenChange(nextOpen);
  }

  async function handleSubmit() {
    if (isSubmitting) return;
    setSubmitError(undefined);
    let valid = true;

    if (name.trim() === "") {
      setNameError(CREATE_ANNUITY_DIALOG_COPY.nameRequiredError);
      valid = false;
    } else {
      setNameError(undefined);
    }

    let resolvedMonthlyAmount: number | undefined;
    let resolvedDuration: number | undefined;
    let resolvedPresentValue: number | undefined;
    let resolvedAnnualRate: number | undefined;

    if (mode === AnnuityMode.Flat) {
      const parsed = parseFloat(monthlyAmount);
      if (isNaN(parsed) || parsed <= 0) {
        setMonthlyAmountError(
          CREATE_ANNUITY_DIALOG_COPY.monthlyAmountInvalidError,
        );
        valid = false;
      } else {
        setMonthlyAmountError(undefined);
        resolvedMonthlyAmount = parsed;
      }
    } else {
      const pv = parseFloat(presentValue);
      if (isNaN(pv) || pv <= 0) {
        setPresentValueError(
          CREATE_ANNUITY_DIALOG_COPY.presentValueInvalidError,
        );
        valid = false;
      } else {
        setPresentValueError(undefined);
        resolvedPresentValue = pv;
      }

      const rate = parseFloat(annualRate);
      if (isNaN(rate) || rate <= 0) {
        setAnnualRateError(CREATE_ANNUITY_DIALOG_COPY.annualRateInvalidError);
        valid = false;
      } else {
        setAnnualRateError(undefined);
        resolvedAnnualRate = rate;
      }

      if (!isDurationValid) {
        setDurationMonthsError(CREATE_ANNUITY_DIALOG_COPY.durationInvalidError);
        valid = false;
      } else {
        setDurationMonthsError(undefined);
        resolvedDuration = durNum;
      }

      if (valid) {
        resolvedMonthlyAmount = calculateMonthlyPayment({
          annualRatePercent: rate,
          durationMonths: durNum,
          presentValue: pv,
        });
      }
    }

    if (!valid || resolvedMonthlyAmount === undefined) return;

    setIsSubmitting(true);
    try {
      await onSubmit({
        annualRatePercent: resolvedAnnualRate,
        durationMonths: resolvedDuration,
        monthlyAmount: resolvedMonthlyAmount,
        monthlyMode:
          mode === AnnuityMode.PV
            ? AnnuityMonthlyMode.PVDerived
            : AnnuityMonthlyMode.Flat,
        name: name.trim(),
        presentValue: resolvedPresentValue,
      });
      handleOpenChange(false);
    } catch {
      setSubmitError(CREATE_ANNUITY_DIALOG_COPY.submitError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <CreateAnnuityDialogView
      open={open}
      onOpenChange={handleOpenChange}
      mode={mode}
      onModeChange={setMode}
      name={name}
      onNameChange={setName}
      monthlyAmount={monthlyAmount}
      onMonthlyAmountChange={setMonthlyAmount}
      presentValue={presentValue}
      onPresentValueChange={setPresentValue}
      annualRate={annualRate}
      onAnnualRateChange={setAnnualRate}
      durationMonths={durationMonths}
      onDurationMonthsChange={(value) => {
        setDurationMonths(value);
        setDurationMonthsError(undefined);
      }}
      monthlyPreview={monthlyPreview}
      nameError={nameError}
      monthlyAmountError={monthlyAmountError}
      presentValueError={presentValueError}
      annualRateError={annualRateError}
      durationMonthsError={durationMonthsError}
      submitError={submitError}
      onSubmit={() => void handleSubmit()}
      isSubmitting={isSubmitting}
    />
  );
}
