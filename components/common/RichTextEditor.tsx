"use client";

import React, { useEffect, useMemo, useRef } from "react";
import dynamic from "next/dynamic";
import "react-quill/dist/quill.snow.css";

// Quill touches `document` on import, so it must never render on the server.
const QuillEditor = dynamic(() => import("react-quill"), {
  ssr: false,
  loading: () => <div className="h-[9.5rem] rounded-xl border border-slate-200 skeleton" />,
});

const RichTextEditor = ({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (html: string) => void;
  label: string;
}) => {
  const modules = useMemo(
    () => ({
      toolbar: {
        container: [
          ["bold", "italic", "underline"],
          [{ list: "bullet" }, { list: "ordered" }],
          ["link"],
          ["clean"],
        ],
      },
    }),
    []
  );

  // Quill's toolbar buttons have no names of their own.
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const name = () => {
      const labels: Record<string, string> = {
        ".ql-bold": "Bold", ".ql-italic": "Italic", ".ql-underline": "Underline",
        '.ql-list[value="bullet"]': "Bullet list", '.ql-list[value="ordered"]': "Numbered list",
        ".ql-link": "Link", ".ql-clean": "Clear formatting",
      };
      const found = el.querySelector(".ql-toolbar");
      if (!found) return false;
      for (const [sel, text] of Object.entries(labels)) {
        const b = found.querySelector(sel);
        b?.setAttribute("aria-label", text);
        b?.setAttribute("title", text);
      }
      el.querySelector(".ql-editor")?.setAttribute("aria-label", label);
      return true;
    };
    if (name()) return;
    const mo = new MutationObserver(() => name() && mo.disconnect());
    mo.observe(el, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [label]);

  return (
    <div ref={root} role="group" aria-label={label}>
      <QuillEditor
        theme="snow"
        value={value}
        modules={modules}
        // Quill also reports its own clean-up when content is set from outside; only typing counts.
        onChange={(html: string, _delta: any, source: string) => {
          if (source === "user") onChange(html === "<p><br></p>" ? "" : html);
        }}
      />
    </div>
  );
};

export default RichTextEditor;
