"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { useFormContext } from "@/lib/context/FormProvider";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { compressImage } from "@/lib/utils/imageCompression";
import { cn } from "@/lib/utils";
import { Field, FormCard } from "../FormParts";

const FIELDS = [
  { name: "firstName", label: "First name", auto: "given-name" },
  { name: "lastName", label: "Last name", auto: "family-name" },
  { name: "jobTitle", label: "Job title", auto: "organization-title", wide: true, placeholder: "The role you want" },
  { name: "email", label: "Email", auto: "email", type: "email" },
  { name: "phone", label: "Phone", auto: "tel", type: "tel" },
  { name: "address", label: "Location", auto: "off", wide: true, placeholder: "City, country" },
];

const PersonalDetailsForm = () => {
  const { formData, handleInputChange, setFields } = useFormContext();
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const onPhoto = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      const small = await compressImage(file);
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(small);
      });
      setFields({ profilePhoto: url });
    } catch {
      toast({
        title: "That image didn't work",
        description: "Try a JPG or PNG file.",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const position = formData?.photoPosition || "right";

  return (
    <FormCard title="Personal details" hint="How recruiters reach you. It appears at the top of your resume.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <Field key={f.name} label={f.label} className={f.wide ? "sm:col-span-2" : ""}>
            {(id) => (
              <Input
                id={id}
                name={f.name}
                type={f.type ?? "text"}
                autoComplete={f.auto}
                placeholder={f.placeholder}
                value={formData?.[f.name] ?? ""}
                onChange={handleInputChange}
              />
            )}
          </Field>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-5">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          aria-label={formData?.profilePhoto ? "Change photo" : "Add photo"}
          className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-dashed border-slate-300 bg-slate-50 text-slate-400 transition-colors hover:border-slate-900 hover:text-slate-900"
        >
          {busy ? (
            <Loader2 className="size-5 animate-spin" />
          ) : formData?.profilePhoto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={formData.profilePhoto} alt="" className="size-full object-cover" />
          ) : (
            <ImagePlus className="size-5" />
          )}
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-slate-700">Photo</p>
          <p className="text-xs text-slate-500">Optional. Leave it out for jobs in the US, UK or Canada.</p>
        </div>
        {formData?.profilePhoto && (
          <div className="flex items-center gap-2">
            {(formData?.template || "classic") === "classic" && (
              <div role="group" aria-label="Photo position" className="flex rounded-full border border-slate-200 p-0.5">
                {(["left", "center", "right"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={position === p}
                    onClick={() => setFields({ photoPosition: p })}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs capitalize transition-colors",
                      position === p ? "bg-slate-900 text-slate-50" : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
            <Button type="button" size="sm" variant="ghost" onClick={() => setFields({ profilePhoto: "" })}>
              Remove
            </Button>
          </div>
        )}
      </div>
    </FormCard>
  );
};

export default PersonalDetailsForm;
