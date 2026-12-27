"use client";

import React from "react";
import { Globe, Plus, X } from "lucide-react";
import { platformIcons } from "@/components/resume/parts";
import { SortableList } from "@/components/common/SortableList";
import { Button } from "@/components/ui/button";
import { useListField } from "@/lib/context/FormProvider";
import { normalisePlatform } from "@/lib/resume/format";
import { FormCard } from "../FormParts";

const PLATFORMS: Record<string, string> = {
  linkedin: "LinkedIn",
  github: "GitHub",
  portfolio: "Website",
  twitter: "X (Twitter)",
  leetcode: "LeetCode",
  codechef: "CodeChef",
  hackerrank: "HackerRank",
};

const SocialProfilesForm = () => {
  const field = useListField("socialProfiles", () => ({ platform: "portfolio", url: "" }));

  return (
    <FormCard title="Links" hint="Paste a link and we'll recognise the site.">
      <SortableList items={field.list} getId={(p) => p._id} onReorder={field.replace} className="space-y-2">
        {(item, _i, handle) => {
          const Icon = platformIcons[item.platform] ?? Globe;
          return (
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1.5 sm:flex-nowrap">
              {handle}
              <Icon className="mx-1 size-4 shrink-0 text-slate-500" />
              <select
                aria-label="Site"
                value={item.platform || "portfolio"}
                onChange={(e) => field.update(item._id, "platform", e.target.value)}
                className="h-9 rounded-lg bg-transparent pr-1 text-sm text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20"
              >
                {Object.entries(PLATFORMS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
              <input
                aria-label="Link"
                type="url"
                value={item.url ?? ""}
                placeholder="linkedin.com/in/you"
                onChange={(e) => {
                  const url = e.target.value;
                  const guess = normalisePlatform("", url);
                  const platform = guess !== "portfolio" ? guess : item.platform || "portfolio";
                  field.set(item._id, { url, platform }, "url");
                }}
                className="h-9 min-w-[10rem] flex-1 rounded-lg bg-transparent px-2 text-sm placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20"
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-8 shrink-0 text-slate-400 hover:text-red-600"
                onClick={() => field.remove(item._id)}
                aria-label="Delete link"
              >
                <X className="size-4" />
              </Button>
            </div>
          );
        }}
      </SortableList>
      <Button variant="outline" size="sm" className="mt-4" onClick={() => field.add()}>
        <Plus className="size-4" /> Add link
      </Button>
    </FormCard>
  );
};

export default SocialProfilesForm;
