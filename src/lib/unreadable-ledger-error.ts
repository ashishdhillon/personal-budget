/**
 * A change refused, with nothing written, because it would store an amount
 * worked out from a ledger that has a record the app can't read.
 */
export class UnreadableLedgerError extends Error {
  constructor(ledgerId: string) {
    super(`Ledger ${ledgerId} has a record that can't be read`);
    this.name = "UnreadableLedgerError";
  }
}
