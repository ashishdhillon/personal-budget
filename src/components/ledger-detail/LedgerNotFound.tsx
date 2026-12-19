import Link from "next/link";

import { PageContainer } from "@/components/app-shell/PageContainer";
import { PageBreadcrumb } from "@/components/breadcrumb/PageBreadcrumb";
import {
  LEDGER_DETAIL_COPY,
  LEDGER_NOT_FOUND_COPY,
} from "@/components/ledger-detail/copy";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/** Shown in place of the ledger page when no ledger has the page's ID. */
export function LedgerNotFound() {
  return (
    <PageContainer className="flex flex-col gap-6">
      <PageBreadcrumb
        ancestors={[
          { href: "/ledgers", label: LEDGER_DETAIL_COPY.breadcrumbParent },
        ]}
      />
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
    </PageContainer>
  );
}
