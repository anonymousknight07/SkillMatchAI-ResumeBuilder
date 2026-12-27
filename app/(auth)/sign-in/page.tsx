import { SignIn } from "@clerk/nextjs";
import Link from "next/link";
import React from "react";
import { LogoMark } from "@/components/layout/Header";
import { safePath } from "@/lib/safePath";

const Page = ({ searchParams }: { searchParams: { redirect_url?: string } }) => {
  const next = safePath(searchParams?.redirect_url);
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 p-6">
      <Link href="/" className="flex items-center gap-2 text-slate-900" aria-label="SkillMatch home">
        <LogoMark />
        <span className="text-[26px] tracking-[-0.03em]">SkillMatch</span>
      </Link>
      <h1 className="heading text-center text-3xl md:text-4xl">
        {"Welcome back."}
        <br />
        <span className="accent">{"Pick up where you left off."}</span>
      </h1>
      <SignIn
        forceRedirectUrl={next}
        signUpUrl={`/sign-up?redirect_url=${encodeURIComponent(next)}`}
        routing="hash"
      />
    </div>
  );
};

export default Page;
