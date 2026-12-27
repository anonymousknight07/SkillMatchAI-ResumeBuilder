import Link from "next/link";
import React from "react";
import SignUpCard from "@/components/common/SignUpCard";
import Logo from "@/components/common/Logo";
import { safePath } from "@/lib/safePath";

const Page = ({ searchParams }: { searchParams: { redirect_url?: string } }) => {
  const next = safePath(searchParams?.redirect_url);
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 p-6">
      <Link href="/" className="flex items-center gap-2 text-slate-900" aria-label="SkillMatch home">
        <Logo />
      </Link>
      <h1 className="heading text-center text-3xl md:text-4xl">
        {"Create your account."}
        <br />
        <span className="accent">{"Your next resume starts here."}</span>
      </h1>
      <SignUpCard next={next} />
    </div>
  );
};

export default Page;
