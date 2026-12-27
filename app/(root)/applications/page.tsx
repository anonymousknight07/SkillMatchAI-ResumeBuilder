import React, { Suspense } from "react";
import PageWrapper from "@/components/common/PageWrapper";
import Header from "@/components/layout/Header";
import ApplicationsBoard from "@/components/applications/ApplicationsBoard";

export const metadata = { title: "Applications — SkillMatch" };

export default function ApplicationsPage() {
  return (
    <PageWrapper>
      <Header />
      <Suspense>
        <ApplicationsBoard />
      </Suspense>
    </PageWrapper>
  );
}
