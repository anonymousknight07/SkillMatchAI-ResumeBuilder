import React, { cache } from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { currentUser } from "@clerk/nextjs/server";
import FinalResumeView from "@/components/layout/ResumeView";
import { checkResumeOwnership, fetchResume } from "@/lib/actions/resume.actions";

/** Null means there is no such resume. Any other failure goes to the error page. */
const load = cache(async (id: string) => {
  try {
    return JSON.parse(await fetchResume(id));
  } catch (e: any) {
    if (String(e?.message).includes("Resume not found")) return null;
    throw e;
  }
});

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const resume = await load(params.id).catch(() => null);
  const name = [resume?.firstName, resume?.lastName].filter(Boolean).join(" ");
  return {
    title: name ? `${name} — Resume` : "Resume — SkillMatch",
    description: name ? `${name}'s resume, made with SkillMatch.` : "A resume made with SkillMatch.",
    robots: { index: false }, // personal data: only people with the link should find it
  };
}

const MyResume = async ({ params }: { params: { id: string } }) => {
  if (!(await load(params.id))) notFound();
  const user = await currentUser();
  const isOwner = await checkResumeOwnership(user?.id || "", params.id);
  return <FinalResumeView params={params} isOwnerView={isOwner} />;
};

export default MyResume;
