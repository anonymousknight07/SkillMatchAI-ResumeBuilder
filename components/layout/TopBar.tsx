"use client";

import React from "react";
import { Button } from "../ui/button";
import Logo from "@/components/common/Logo";
import Link from "next/link";
import { useRouter } from "next-nprogress-bar";
import { UserButton, useUser } from "@clerk/nextjs";

const TopBar = () => {
  const router = useRouter();
  const user = useUser();

  return (
    <div className="flex w-full justify-between items-center py-3 px-5">
      <Link href="/" className="flex gap-2 items-center">
        <Logo />
      </Link>

      {user ? (
        <div className="flex gap-3 items-center">
          <Button
            variant="outline"
            onClick={() => {
              router.push("/dashboard");
            }}
          >
            Dashboard
          </Button>
          <UserButton />
        </div>
      ) : (
        <Button
          className="btn btn-primary"
          onClick={() => {
            router.push("/sign-up");
          }}
        >
          Get Started
        </Button>
      )}
    </div>
  );
};

export default TopBar;
