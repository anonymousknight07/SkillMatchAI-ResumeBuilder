import React, { Suspense } from "react";
import PageWrapper from "@/components/common/PageWrapper";
import Header from "@/components/layout/Header";
import TemplateGallery from "@/components/templates/TemplateGallery";

export const metadata = {
  title: "Resume templates — SkillMatch AI",
  description: "Form-based and LaTeX resume templates. Pick one and start editing.",
};

export default function TemplatesPage() {
  return (
    <PageWrapper>
      <Header />
      <Suspense>
        <TemplateGallery />
      </Suspense>
    </PageWrapper>
  );
}
