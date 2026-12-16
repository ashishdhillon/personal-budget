export type RulesAction = "check" | "deploy";

export interface SyncRulesOptions {
  action: RulesAction;
  databaseUrl: string;
  source: string;
  token: string;
}

export function parseRules(source: string): unknown;

export function diffRules(
  expected: unknown,
  live: unknown,
  path?: string,
): string[];

export function readDatabaseUrl(config: string): string;

export function parseArgs(argv: string[]): {
  action: RulesAction;
  environment: "staging" | "production";
};

export function assertNoDrift(environment: string, drift: string[]): void;

export function syncRules(options: SyncRulesOptions): Promise<string[]>;
