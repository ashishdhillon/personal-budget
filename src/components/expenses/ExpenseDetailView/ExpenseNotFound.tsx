import Link from "next/link";

import { EXPENSE_DETAIL_VIEW_COPY as COPY } from "@/components/expenses/ExpenseDetailView/ExpenseDetailView.copy";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/** Shown in place of the expense when none has the page's ID. */
export function ExpenseNotFound() {
  return (
    <Card className="mx-auto flex w-full max-w-md flex-col items-center gap-4 p-8 text-center">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          {COPY.notFoundTitle}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {COPY.notFoundDescription}
        </p>
      </div>
      <Link href="/expenses" className={buttonVariants()}>
        {COPY.backLink}
      </Link>
    </Card>
  );
}
