/** How far one of the ledger page's separate reads has got. */
export type LoadState = "error" | "loading" | "ready";

export function toLoadState(isLoading: boolean, hasError: boolean): LoadState {
  if (hasError) return "error";
  return isLoading ? "loading" : "ready";
}
