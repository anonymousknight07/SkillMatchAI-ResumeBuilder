import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { currentUser } from "@clerk/nextjs/server";
import PageWrapper from "@/components/common/PageWrapper";
import Header from "@/components/layout/Header";
import CareerStudio from "@/components/studio/CareerStudio";
import { checkResumeOwnership } from "@/lib/actions/resume.actions";

export const metadata = { title: "Career Studio — SkillMatch" };

const StudioPage = async ({ params }: { params: { id: string } }) => {
  const user = await currentUser();
  if (!(await checkResumeOwnership(user?.id || "", params.id))) return redirect("/dashboard");

  return (
    <PageWrapper>
      <Header />
      <div className="mx-auto max-w-[1500px] px-4 pb-20 pt-6 sm:px-6 lg:px-8">
        <Suspense>
          <CareerStudio resumeId={params.id} />
        </Suspense>
      </div>
    </PageWrapper>
  );
};

export default StudioPage;
