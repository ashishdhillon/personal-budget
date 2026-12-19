import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import AnnuitiesPage from "@/app/(app)/annuities/page";
import { ANNUITY_LIST_COPY } from "@/components/annuities/copy";
import { PAGE_BREADCRUMB_COPY } from "@/components/breadcrumb/PageBreadcrumb";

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
});
