import React from "react";
import { redirect } from "next/navigation";
import { currentUser } from "@clerk/nextjs/server";
import PageWrapper from "@/components/common/PageWrapper";
import Header from "@/components/layout/Header";
import ResumeEditor from "@/components/layout/my-resume/ResumeEditor";
import { checkResumeOwnership, fetchResume } from "@/lib/actions/resume.actions";

export const metadata = { title: "Edit resume — SkillMatch" };

const EditResume = async ({ params }: { params: { id: string } }) => {
  const user = await currentUser();
  if (!(await checkResumeOwnership(user?.id || "", params.id))) return redirect("/dashboard");

  // LaTeX resumes have their own code editor.
  const resume = JSON.parse(await fetchResume(params.id));
  if (resume?.kind === "latex") return redirect(`/my-resume/${params.id}/latex`);

  return (
    <PageWrapper>
      <Header compact />
      <ResumeEditor params={params} />
    </PageWrapper>
  );
};

export default EditResume;
