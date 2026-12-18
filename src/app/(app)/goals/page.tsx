"use client";

import { Suspense } from "react";

import { GoalsPageContent } from "@/components/goals/GoalsPageContent";

// GoalsPageContent reads the URL, which needs a Suspense boundary above it.
export default function GoalsPage() {
  return (
    <Suspense>
      <GoalsPageContent />
    </Suspense>
  );
}
