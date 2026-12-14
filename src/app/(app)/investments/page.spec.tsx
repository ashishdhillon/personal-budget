import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  INVESTMENTS_VIEW_COPY,
  POSTURE_CARD_COPY,
  TARGET_ALLOCATION_COPY,
} from "@/components/investments/copy";
import { DELETE_HOLDING_DIALOG_COPY } from "@/components/investments/DeleteHoldingDialog.copy";
import { HOLDING_DIALOG_COPY } from "@/components/investments/HoldingDialog.copy";
import {
  type InvestmentAccount,
  Posture,
} from "@/lib/firebase/schema/investments";
import {
  makeInvestmentAccount,
  makeInvestmentsSummaryData,
} from "@/lib/reconciliation/fixtures";
import * as accountsService from "@/services/investment-accounts";
import * as summaryService from "@/services/investments-summary";
import * as settingsService from "@/services/user-settings";

import InvestmentsPage from "./page";

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ loading: false, user: { uid: "uid-1" } }),
}));
vi.mock("@/services/investment-accounts");
vi.mock("@/services/investments-summary");
vi.mock("@/services/user-settings");

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(accountsService.createInvestmentAccount).mockResolvedValue(bonds);
});

afterEach(cleanup);

interface PageData {
  accounts?: InvestmentAccount[];
  posture?: Posture;
}

/**
 * Serves `before`, then `after` once the page refetches. The refetch fails
 * when `after` is undefined.
 */
async function renderPage(before: PageData, after: PageData | undefined) {
  const respondWith = (data: PageData) =>
    makeInvestmentsSummaryData({ accounts: [], ledgerFigures: [], ...data });
  const request = vi
    .mocked(summaryService.getInvestmentsSummary)
    .mockResolvedValueOnce(respondWith(before));
  if (after === undefined) {
    request.mockRejectedValue(new Error("Investments request failed: 500"));
  } else {
    request.mockResolvedValue(respondWith(after));
  }
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <InvestmentsPage />
    </QueryClientProvider>,
  );
  await screen.findByText(TARGET_ALLOCATION_COPY.addButton);
}

function addBonds() {
  fireEvent.click(screen.getByText(TARGET_ALLOCATION_COPY.addButton));
  fireEvent.change(screen.getByLabelText(HOLDING_DIALOG_COPY.nameLabel), {
    target: { value: "Bonds" },
  });
  fireEvent.change(
    screen.getByLabelText(HOLDING_DIALOG_COPY.targetPercentLabel),
    { target: { value: "40" } },
  );
  fireEvent.click(screen.getByText(HOLDING_DIALOG_COPY.saveButton));
}

function deleteBonds() {
  fireEvent.click(
    screen.getByLabelText(TARGET_ALLOCATION_COPY.deleteLabel("Bonds")),
  );
  fireEvent.click(
    screen.getByRole("button", {
      name: DELETE_HOLDING_DIALOG_COPY.confirmButton,
    }),
  );
}

const stocks = makeInvestmentAccount({ id: "stocks", name: "Stocks" });
const bonds = makeInvestmentAccount({
  currentPercent: 12,
  id: "bonds",
  name: "Bonds",
  targetPercent: 40,
});

describe("InvestmentsPage — adding a holding", () => {
  it("saves the entered values", async () => {
    await renderPage({}, { accounts: [bonds] });
    addBonds();
    await waitFor(() => {
      expect(accountsService.createInvestmentAccount).toHaveBeenCalledWith(
        "uid-1",
        { currentPercent: 0, name: "Bonds", targetPercent: 40 },
      );
    });
  });

  it("shows a first holding that doesn't reach 100%", async () => {
    await renderPage({}, { accounts: [bonds] });
    addBonds();
    expect(
      await screen.findByText(TARGET_ALLOCATION_COPY.totalNotFull(40)),
    ).toBeDefined();
  });

  it("says the figures are out of date when they can't be refreshed", async () => {
    await renderPage({}, undefined);
    addBonds();
    expect(
      await screen.findByText(INVESTMENTS_VIEW_COPY.refreshFailed),
    ).toBeDefined();
  });

  it("closes the dialog without waiting for the refresh", async () => {
    await renderPage({}, {});
    vi.mocked(summaryService.getInvestmentsSummary).mockReturnValue(
      new Promise(() => undefined),
    );
    addBonds();
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("shows the new holding even when the refresh fails", async () => {
    await renderPage({}, undefined);
    addBonds();
    await screen.findByText(INVESTMENTS_VIEW_COPY.refreshFailed);
    expect(screen.getByText("Bonds")).toBeDefined();
  });
});

describe("InvestmentsPage — editing a holding", () => {
  it("writes every field", async () => {
    await renderPage({ accounts: [stocks, bonds] }, {});
    fireEvent.click(
      screen.getByLabelText(TARGET_ALLOCATION_COPY.editLabel("Bonds")),
    );
    fireEvent.change(
      screen.getByLabelText(HOLDING_DIALOG_COPY.targetPercentLabel),
      { target: { value: "55" } },
    );
    fireEvent.click(screen.getByText(HOLDING_DIALOG_COPY.saveButton));
    await waitFor(() => {
      expect(accountsService.updateInvestmentAccount).toHaveBeenCalledWith(
        "uid-1",
        "bonds",
        { currentPercent: 12, name: "Bonds", targetPercent: 55 },
      );
    });
  });
});

describe("InvestmentsPage — deleting a holding", () => {
  it("deletes the chosen holding", async () => {
    await renderPage({ accounts: [stocks, bonds] }, { accounts: [stocks] });
    deleteBonds();
    await waitFor(() => {
      expect(accountsService.deleteInvestmentAccount).toHaveBeenCalledWith(
        "uid-1",
        "bonds",
      );
    });
  });

  it("removes it from the page", async () => {
    await renderPage({ accounts: [bonds] }, {});
    deleteBonds();
    expect(
      await screen.findByText(TARGET_ALLOCATION_COPY.noHoldings),
    ).toBeDefined();
  });
});

describe("InvestmentsPage — posture", () => {
  it("saves the chosen posture", async () => {
    await renderPage({}, { posture: Posture.Conservative });
    fireEvent.click(screen.getByText(POSTURE_CARD_COPY.postureConservative));
    await waitFor(() => {
      expect(settingsService.updateUserSettings).toHaveBeenCalledWith("uid-1", {
        reconciliationPosture: Posture.Conservative,
      });
    });
  });

  it("selects the saved posture even when the refresh fails", async () => {
    await renderPage({}, undefined);
    const option = screen.getByText(POSTURE_CARD_COPY.postureConservative);
    fireEvent.click(option);
    await screen.findByText(INVESTMENTS_VIEW_COPY.refreshFailed);
    expect(option.getAttribute("aria-pressed")).toBe("true");
  });

  it("says when the posture couldn't be saved", async () => {
    vi.mocked(settingsService.updateUserSettings).mockRejectedValue(
      new Error("denied"),
    );
    await renderPage({}, {});
    fireEvent.click(screen.getByText(POSTURE_CARD_COPY.postureConservative));
    expect(await screen.findByText(POSTURE_CARD_COPY.saveError)).toBeDefined();
  });
});
