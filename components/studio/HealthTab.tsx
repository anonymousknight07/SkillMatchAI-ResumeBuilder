"use client";

import React, { useMemo } from "react";
import { AlertTriangle, ArrowRight, Check, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CheckLevel, checkResumeHealth } from "@/lib/resume/analyzer";
import { useFormContext } from "@/lib/context/FormProvider";
import { Card, Gauge } from "./shared";
import { useStudio } from "./StudioContext";

const ICON: Record<CheckLevel, React.ReactNode> = {
  pass: <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-label="Passed" />,
  warn: <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" aria-label="Could be better" />,
  fail: <XCircle className="mt-0.5 size-4 shrink-0 text-red-600" aria-label="Needs fixing" />,
};

const HealthTab = () => {
  const { formData } = useFormContext();
  const { openEditor } = useStudio();
  const report = useMemo(() => checkResumeHealth(formData), [formData]);
  const issues = report.checks
    .filter((c) => c.level !== "pass")
    .sort((a, b) => Number(b.level === "fail") - Number(a.level === "fail"));
  const passes = report.checks.filter((c) => c.level === "pass");

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[280px_1fr]">
      <Card className="text-center">
        <Gauge value={report.score} label={`Grade ${report.grade}`} />
        <p className="mt-4 text-sm text-slate-700">
          {report.score >= 85
            ? issues.length
              ? "Ready to send. The tips here are finishing touches."
              : "Ready to send."
            : report.score >= 65
            ? "A solid base. The tips here will sharpen it."
            : "Start with the red items. They matter most."}
        </p>
        <dl className="mt-6 grid grid-cols-2 gap-y-5 border-t border-slate-200 pt-5">
          {[
            ["Words", report.stats.words],
            ["Bullets", report.stats.bullets],
            ["With a number", report.stats.quantified],
            ["Strong openers", report.stats.actionVerbs],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="text-2xl tracking-[-0.02em] tabular-nums text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-xs text-slate-500">Worked out in your browser. No AI involved.</p>
      </Card>

      <div className="space-y-5">
        <Card title={issues.length ? `${issues.length} thing${issues.length === 1 ? "" : "s"} to improve` : "Nothing to improve"}>
          {issues.length === 0 ? (
            <p className="text-sm text-slate-600">Every check passed. Match it to a job next.</p>
          ) : (
            <ul className="-my-3 divide-y divide-slate-200">
              {issues.map((c) => (
                <li key={c.id} className="flex items-start gap-3 py-3.5">
                  {ICON[c.level]}
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] text-slate-900">{c.label}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{c.detail}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => openEditor(c.step)} aria-label={`Fix: ${c.label}`}>
                    Fix <ArrowRight className="size-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        {passes.length > 0 && (
          <Card title={`${passes.length} check${passes.length === 1 ? "" : "s"} passed`}>
            <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {passes.map((c) => (
                <li key={c.id} className="flex items-start gap-2 text-sm">
                  {ICON.pass}
                  <span className="text-slate-500">
                    <span className="block text-slate-900">{c.label}</span>
                    {c.detail}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
};

export default HealthTab;
