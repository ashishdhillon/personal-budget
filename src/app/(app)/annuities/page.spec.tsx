import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import AnnuitiesPage from "@/app/(app)/annuities/page";
import {
  ANNUITY_LIST_COPY,
  CREATE_ANNUITY_DIALOG_COPY,
} from "@/components/annuities/copy";
import { PAGE_BREADCRUMB_COPY } from "@/components/breadcrumb/PageBreadcrumb";
import { AnnuityMonthlyMode } from "@/lib/firebase/schema/annuities";
import { createAnnuity } from "@/services/annuities";

vi.mock("@/hooks/use-annuities", () => ({
  useAnnuities: () => ({ annuities: [], isLoading: false }),
}));

vi.mock("@/hooks/use-annuity-payments", () => ({
  useAnnuityPayments: () => ({ payments: [] }),
}));

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ loading: false, user: { uid: "uid-1" } }),
}));

vi.mock("@/hooks/use-delete-annuity", () => ({
  useDeleteAnnuity: () => ({ deleteOne: vi.fn(), isDeleting: false }),
}));

vi.mock("@/hooks/use-update-annuity", () => ({
  useUpdateAnnuity: () => ({ isSubmitting: false, updateOne: vi.fn() }),
}));

vi.mock("@/services/annuities", () => ({ createAnnuity: vi.fn() }));

afterEach(cleanup);

describe("AnnuitiesPage", () => {
  it("has a breadcrumb back to the dashboard", () => {
    render(<AnnuitiesPage />);
    expect(
      screen.getByRole("navigation", { name: PAGE_BREADCRUMB_COPY.navLabel })
        .textContent,
    ).toBe(`${PAGE_BREADCRUMB_COPY.dashboard} / ${ANNUITY_LIST_COPY.title}`);
  });

  it("creates an annuity from loan terms with its starting value and rate", async () => {
    render(<AnnuitiesPage />);
    fireEvent.click(
      screen.getByRole("button", { name: ANNUITY_LIST_COPY.newAnnuityButton }),
    );
    fireEvent.click(
      screen.getByText(CREATE_ANNUITY_DIALOG_COPY.modeLoanButton),
    );
    for (const [label, value] of [
      [CREATE_ANNUITY_DIALOG_COPY.nameLabel, "Car Loan"],
      [CREATE_ANNUITY_DIALOG_COPY.presentValueLabel, "10000"],
      [CREATE_ANNUITY_DIALOG_COPY.annualRateLabel, "5"],
      [CREATE_ANNUITY_DIALOG_COPY.durationLabel, "12"],
    ] as const) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    }
    fireEvent.click(screen.getByText(CREATE_ANNUITY_DIALOG_COPY.submitButton));

    await waitFor(() => {
      expect(createAnnuity).toHaveBeenCalledWith(
        "uid-1",
        expect.objectContaining({
          annualRatePercent: 5,
          durationMonths: 12,
          monthlyMode: AnnuityMonthlyMode.PVDerived,
          presentValue: 10000,
        }),
      );
    });
  });
});
