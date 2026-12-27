"use client";

import React, { useEffect, useState } from "react";
import { SignUp } from "@clerk/nextjs";
import { readSignUpEmail } from "@/lib/signUpEmail";

/** Clerk's sign-up form, filled in with the email typed on the homepage. */
const SignUpCard = ({ next }: { next: string }) => {
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => setEmail(readSignUpEmail()), []);

  // The form reads its starting values once, so wait for them.
  if (email === null) return <div className="h-[420px] w-full max-w-[400px] rounded-2xl skeleton" />;
  return (
    <SignUp
      forceRedirectUrl={next}
      signInUrl={`/sign-in?redirect_url=${encodeURIComponent(next)}`}
      routing="hash"
      initialValues={email ? { emailAddress: email } : undefined}
    />
  );
};

export default SignUpCard;
