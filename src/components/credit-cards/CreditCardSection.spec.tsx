import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CREDIT_CARD_DIALOG_COPY } from "@/components/credit-cards/CreditCardDialog.copy";
import { CREDIT_CARD_LIST_COPY } from "@/components/credit-cards/CreditCardList.copy";
import { CreditCardSection } from "@/components/credit-cards/CreditCardSection";
import { DELETE_CREDIT_CARD_DIALOG_COPY } from "@/components/credit-cards/DeleteCreditCardDialog.copy";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  list: vi.fn(),
  remove: vi.fn(),
  update: vi.fn(),
}));

vi.mock("@/services/credit-cards", () => ({
  createCreditCard: mocks.create,
  deleteCreditCard: mocks.remove,
  getCreditCards: mocks.list,
  updateCreditCard: mocks.update,
}));

vi.mock("@/hooks/use-reconciliation-expenses", () => ({
  useReconciliationExpenses: () => ({
    error: undefined,
    isLoading: false,
    reconciliationExpenses: [
      {
        cardId: "rewards",
        id: "e1",
        name: "Streaming",
        type: ReconciliationExpenseType.NotSetAside,
        typicalAmount: 15,
      },
      {
        id: "e2",
        name: "Rent",
        type: ReconciliationExpenseType.StatementBalance,
        typicalAmount: 1500,
      },
    ],
  }),
}));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.list.mockResolvedValue([{ id: "rewards", name: "Rewards Card" }]);
});

afterEach(cleanup);

async function renderAndClick(name: string) {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <CreditCardSection uid="uid-1" />
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole("button", { name }));
}

function enterNameAndSave(name: string) {
  fireEvent.change(screen.getByLabelText(CREDIT_CARD_DIALOG_COPY.nameLabel), {
    target: { value: name },
  });
  fireEvent.click(
    screen.getByRole("button", { name: CREDIT_CARD_DIALOG_COPY.submitButton }),
  );
}

describe("CreditCardSection", () => {
  it("adds a card", async () => {
    await renderAndClick(CREDIT_CARD_LIST_COPY.addButton);
    enterNameAndSave("Store card");
    await waitFor(() => {
      expect(mocks.create).toHaveBeenCalledExactlyOnceWith({
        name: "Store card",
      });
    });
  });

  it("renames the chosen card", async () => {
    await renderAndClick(CREDIT_CARD_LIST_COPY.editAriaLabel("Rewards Card"));
    enterNameAndSave("Travel card");
    await waitFor(() => {
      expect(mocks.update).toHaveBeenCalledExactlyOnceWith("rewards", {
        name: "Travel card",
      });
    });
  });

  it("lists only the card's own expenses before deleting it", async () => {
    await renderAndClick(CREDIT_CARD_LIST_COPY.deleteAriaLabel("Rewards Card"));
    const dialog = screen.getByRole("dialog");
    expect(
      [...dialog.querySelectorAll("li")].map((item) => item.textContent),
    ).toEqual(["Streaming"]);
  });

  it("deletes the chosen card once confirmed", async () => {
    await renderAndClick(CREDIT_CARD_LIST_COPY.deleteAriaLabel("Rewards Card"));
    fireEvent.click(
      screen.getByRole("button", {
        name: DELETE_CREDIT_CARD_DIALOG_COPY.confirmButton,
      }),
    );
    await waitFor(() => {
      expect(mocks.remove).toHaveBeenCalledExactlyOnceWith("rewards");
    });
  });
});
