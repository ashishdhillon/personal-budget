import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import LedgersPage from "@/app/(app)/ledgers/page";
import {
  CREATE_LEDGER_DIALOG_COPY,
  LEDGERS_PAGE_COPY,
} from "@/components/ledgers";

const router = vi.hoisted(() => ({ push: vi.fn() }));
const service = vi.hoisted(() => ({
  createLedger: vi.fn(),
  deleteLedger: vi.fn(),
  getLedgers: vi.fn(),
  updateLedger: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: { uid: "uid-1" }, loading: false }),
}));
vi.mock("@/services/ledgers", () => service);

afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
});

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <LedgersPage />
    </QueryClientProvider>,
  );
}

describe("LedgersPage", () => {
  it("opens the new ledger's page after creating it", async () => {
    service.getLedgers.mockResolvedValue([]);
    service.createLedger.mockResolvedValue({
      id: "ledger-9",
      name: "Vacation",
      cashBalance: 0,
      investmentBalance: 0,
    });
    renderPage();

    fireEvent.click(
      await screen.findByRole("button", {
        name: LEDGERS_PAGE_COPY.emptyStateCreateButton,
      }),
    );
    fireEvent.change(
      screen.getByLabelText(CREATE_LEDGER_DIALOG_COPY.nameLabel),
      { target: { value: "Vacation" } },
    );
    fireEvent.click(screen.getByText(CREATE_LEDGER_DIALOG_COPY.submitButton));

    await waitFor(() => {
      expect(router.push).toHaveBeenCalledWith("/ledgers/ledger-9");
    });
  });

  it("shows an error, not the empty state, when the ledgers fail to load", async () => {
    service.getLedgers.mockRejectedValue(new Error("500"));
    renderPage();
    await screen.findByText(LEDGERS_PAGE_COPY.loadError);
    expect(screen.queryByText(LEDGERS_PAGE_COPY.emptyStateMessage)).toBeNull();
  });
});
