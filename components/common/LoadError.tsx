"use client";

import React, { useState } from "react";
import { Loader2, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Shown in place of content that couldn't be loaded. Nothing is saved while it shows. */
const LoadError = ({
  title = "We couldn't load this.",
  text = "Your work is safe. Check your connection and try again.",
  onRetry,
}: {
  title?: string;
  text?: string;
  onRetry: () => void | Promise<unknown>;
}) => {
  const [busy, setBusy] = useState(false);
  const retry = async () => {
    setBusy(true);
    await onRetry();
    setBusy(false);
  };
  return (
    <div role="alert" className="mx-auto max-w-md px-6 py-24 text-center">
      <h1 className="heading text-3xl leading-tight">{title}</h1>
      <p className="mt-3 text-slate-600">{text}</p>
      <Button className="mt-6" onClick={retry} disabled={busy}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <RotateCw className="size-4" />} Try again
      </Button>
    </div>
  );
};

export default LoadError;
