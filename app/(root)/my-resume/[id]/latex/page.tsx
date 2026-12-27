import React from "react";
import { redirect } from "next/navigation";
import { currentUser } from "@clerk/nextjs/server";
import PageWrapper from "@/components/common/PageWrapper";
import Header from "@/components/layout/Header";
import LatexEditor from "@/components/latex/LatexEditor";
import { checkResumeOwnership } from "@/lib/actions/resume.actions";

export const metadata = { title: "LaTeX editor — SkillMatch AI" };

const LatexPage = async ({ params }: { params: { id: string } }) => {
  const user = await currentUser();
  const isOwner = await checkResumeOwnership(user?.id || "", params.id);
  if (!isOwner) return redirect("/dashboard");

  return (
    <PageWrapper>
      <Header />
      <LatexEditor resumeId={params.id} />
    </PageWrapper>
  );
};

export default LatexPage;
