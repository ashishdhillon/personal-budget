import Link from "next/link";

import { LEDGER_NOT_FOUND_COPY } from "@/components/ledger-detail/copy";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/** Shown in place of the ledger page when no ledger has the page's ID. */
export function LedgerNotFound() {
  return (
    <div className="px-4 py-8">
      <Card className="mx-auto flex w-full max-w-md flex-col items-center gap-4 p-8 text-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {LEDGER_NOT_FOUND_COPY.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {LEDGER_NOT_FOUND_COPY.description}
          </p>
        </div>
        <Link href="/ledgers" className={buttonVariants()}>
          {LEDGER_NOT_FOUND_COPY.backLink}
        </Link>
      </Card>
    </div>
  );
}
