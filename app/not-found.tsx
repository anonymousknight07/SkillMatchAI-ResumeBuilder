import Link from "next/link";
import PageWrapper from "@/components/common/PageWrapper";
import Header from "@/components/layout/Header";

export const metadata = { title: "Page not found — SkillMatch" };

export default function NotFound() {
  return (
    <PageWrapper>
      <Header />
      <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 py-20 text-center">
        <p className="eyebrow">404</p>
        <h1 className="heading mt-3 text-4xl leading-[1.1] md:text-5xl">
          There&apos;s nothing here.
        </h1>
        <p className="mt-4 text-slate-600">
          The link may be mistyped, or the resume it pointed to was deleted by its owner.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          <Link href="/dashboard" className="btn-primary h-11">
            My resumes
          </Link>
          <Link href="/templates" className="btn-secondary h-11">
            Browse templates
          </Link>
        </div>
      </div>
    </PageWrapper>
  );
}
