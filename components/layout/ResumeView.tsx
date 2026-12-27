"use client";

import Header from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { FormProvider, useFormContext } from "@/lib/context/FormProvider";
import { RWebShare } from "react-web-share";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import ResumePreview from "@/components/layout/my-resume/ResumePreview";
import PageWrapper from "@/components/common/PageWrapper";
import LoadError from "@/components/common/LoadError";
import {
  Braces,
  ChevronDown,
  DownloadIcon,
  FileText,
  Pencil,
  Share2Icon,
  Sparkles,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { fullName, resumeToPlainText, toJsonResume } from "@/lib/resume/format";
import { downloadFile } from "@/components/studio/shared";

function ResumeViewInner({ isOwnerView, resumeId }: { isOwnerView: boolean; resumeId: string }) {
  const { formData, isLoaded, loadError, reload } = useFormContext();
  const [shareUrl, setShareUrl] = useState("");

  useEffect(() => {
    setShareUrl(window.location.href);
  }, []);

  const name = fullName(formData) || "resume";
  const slug = name.replace(/\s+/g, "_");

  const isLatex = formData?.kind === "latex";

  const printPdf = () => {
    if (isLatex) {
      window.location.href = `/api/latex/resume/${resumeId}?download=1`;
      return;
    }
    const prev = document.title;
    document.title = `${slug}_Resume`; // becomes the default PDF filename
    window.print();
    document.title = prev;
  };

  if (loadError) {
    return (
      <>
        <Header />
        <LoadError title="We couldn't load this resume." text="Check your connection and try again." onRetry={reload} />
      </>
    );
  }

  return (
    <>
      <div id="no-print">
        <Header />
        <div className="my-10 mx-6 md:mx-20 lg:mx-36">
          <p className="eyebrow text-center">{isOwnerView ? "Ready to send" : "Shared resume"}</p>
          <h1 className="heading mt-3 text-center text-4xl md:text-5xl">
            {isOwnerView ? (
              <>
                Your resume, <span className="accent">finished.</span>
              </>
            ) : (
              <>
                {isLoaded ? name : "Resume"} <span className="accent">— resume.</span>
              </>
            )}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-center text-slate-600">
            {isOwnerView ? (
              <>
                Download a PDF, export it, or share the link. In the print dialog pick &ldquo;Save as PDF&rdquo;,
                margins &ldquo;None&rdquo; and turn on &ldquo;Background graphics&rdquo;.
              </>
            ) : (
              <>
                Built with SkillMatch AI.{" "}
                <Link href="/sign-up" className="text-sky-600 hover:underline">
                  Make your own, free
                </Link>
                .
              </>
            )}
          </p>
          <div className="flex flex-wrap justify-center gap-3 my-10">
            <div className="flex">
              <Button
                className={isLatex ? "h-12 px-7" : "h-12 rounded-r-none pl-7 pr-5"}
                onClick={printPdf}
                disabled={!isLoaded}
              >
                <DownloadIcon className="size-4" /> Download PDF
              </Button>
              {!isLatex && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    className="h-12 rounded-l-none border-l border-white/20 pl-3 pr-4"
                    disabled={!isLoaded}
                    aria-label="More export formats"
                  >
                    <ChevronDown className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    className="gap-2"
                    onClick={() => downloadFile(`${slug}_Resume.txt`, resumeToPlainText(formData))}
                  >
                    <FileText className="size-4" /> Plain text (ATS-safe)
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="gap-2"
                    onClick={() =>
                      downloadFile(
                        `${slug}_resume.json`,
                        JSON.stringify(toJsonResume(formData), null, 2),
                        "application/json"
                      )
                    }
                  >
                    <Braces className="size-4" /> JSON Resume (open standard)
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              )}
            </div>
            <RWebShare
              data={{
                text: "Check out my resume!",
                url: shareUrl,
                title: `${name}'s Resume`,
              }}
            >
              <Button variant="secondary" className="h-12 px-7">
                <Share2Icon className="size-4" /> Share link
              </Button>
            </RWebShare>
            {isOwnerView && (
              <>
                <Button asChild variant="outline" className="h-12 px-6">
                  <Link href={`/my-resume/${resumeId}/${isLatex ? "latex" : "edit"}`}>
                    <Pencil className="size-4" /> Edit
                  </Link>
                </Button>
                {!isLatex && (
                  <Button asChild variant="outline" className="h-12 px-6">
                    <Link href={`/my-resume/${resumeId}/studio`}>
                      <Sparkles className="size-4" /> Career Studio
                    </Link>
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      <div className="px-6 pt-2 pb-16 max-sm:px-3 max-sm:pb-8 print:p-0">
        <div id="print-area" className="mx-auto max-w-[210mm]">
          {isLatex ? (
            <iframe
              src={`/api/latex/resume/${resumeId}#toolbar=0&view=FitH`}
              title="Resume PDF"
              className="aspect-[210/297] w-full rounded-xl border border-slate-200/80 bg-white shadow-xl"
            />
          ) : (
            <ResumePreview />
          )}
        </div>
      </div>
    </>
  );
}

const FinalResumeView = ({
  params,
  isOwnerView,
}: {
  params: { id: string };
  isOwnerView: boolean;
}) => {
  return (
    <PageWrapper>
      <FormProvider params={params}>
        <ResumeViewInner isOwnerView={isOwnerView} resumeId={params.id} />
      </FormProvider>
    </PageWrapper>
  );
};

export default FinalResumeView;
