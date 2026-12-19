/**
 * MCP tool scopes. Declared and attached to every tool now, but not yet
 * enforced (Phase 1) — the resolver grants all scopes. Declaring them early
 * means Phase 3 scope enforcement needs no tool-by-tool retrofit.
 */

export const DATA_EXPORT = "data:export";
export const GOALS_READ = "goals:read";
export const LEDGERS_READ = "ledgers:read";
export const LEDGERS_WRITE = "ledgers:write";
export const RECONCILIATIONS_READ = "reconciliations:read";
export const TRANSACTIONS_READ = "transactions:read";

export const ALL_SCOPES = [
  DATA_EXPORT,
  GOALS_READ,
  LEDGERS_READ,
  LEDGERS_WRITE,
  RECONCILIATIONS_READ,
  TRANSACTIONS_READ,
] as const;

export type McpScope = (typeof ALL_SCOPES)[number];
