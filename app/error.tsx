"use client";

import { startTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import PageWrapper from "@/components/common/PageWrapper";
import LoadError from "@/components/common/LoadError";
import Header from "@/components/layout/Header";

/** Catches anything a page couldn't handle, such as the database being unreachable. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  useEffect(() => console.error(error), [error]);

  return (
    <PageWrapper>
      <Header />
      <LoadError
        title="This page didn't load."
        text="We couldn't reach the server just now. Nothing you saved is lost."
        onRetry={() =>
          // Fetch the page again, not just the parts already in the browser.
          startTransition(() => {
            router.refresh();
            reset();
          })
        }
      />
    </PageWrapper>
  );
}
