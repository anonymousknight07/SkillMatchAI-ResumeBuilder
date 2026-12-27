"use client";

import { useFormContext } from "@/lib/context/FormProvider";
import React from "react";
import ScaledResume from "@/components/resume/ScaledResume";

const ResumePreview = () => {
  const { formData, isLoaded } = useFormContext();

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center">
        <div className="w-full max-w-[210mm] aspect-[210/297] rounded-sm skeleton" />
      </div>
    );
  }

  return <ScaledResume data={formData} />;
};

export default ResumePreview;
