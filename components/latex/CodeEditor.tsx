"use client";

import React, { forwardRef, useImperativeHandle, useMemo, useRef } from "react";
import CodeMirror, { ReactCodeMirrorRef } from "@uiw/react-codemirror";
import { StreamLanguage, HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { stex } from "@codemirror/legacy-modes/mode/stex";
import { EditorView, keymap } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";

/** Light editorial theme matching the app: frosted white canvas, sky accent, slate ink. */
const theme = EditorView.theme(
  {
    "&": { backgroundColor: "rgba(255,255,255,0.8)", color: "#1a1a19", height: "100%", fontSize: "13px" },
    ".cm-content": { fontFamily: "var(--font-mono), Consolas, monospace", caretColor: "#946230" },
    ".cm-gutters": { backgroundColor: "rgba(247,246,243,0.95)", color: "rgba(26,26,25,0.35)", borderRight: "1px solid rgba(26,26,25,0.06)" },
    ".cm-activeLine": { backgroundColor: "rgba(198,146,86,0.07)" },
    ".cm-activeLineGutter": { backgroundColor: "rgba(198,146,86,0.12)", color: "#1a1a19" },
    ".cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection": {
      backgroundColor: "rgba(198,146,86,0.25) !important",
    },
    ".cm-cursor": { borderLeftColor: "#946230" },
    ".cm-scroller": { overflow: "auto" },
    ".cm-error-line": { backgroundColor: "rgba(239,68,68,0.12)" },
  },
  { dark: false }
);

const highlight = HighlightStyle.define([
  { tag: t.keyword, color: "#946230" }, // \commands
  { tag: [t.tagName, t.typeName], color: "#774e28" },
  { tag: t.comment, color: "#64748b", fontStyle: "italic" },
  { tag: [t.bracket, t.brace], color: "#7c3aed" },
  { tag: [t.string, t.atom], color: "#15803d" },
  { tag: t.number, color: "#b91c1c" },
  { tag: t.variableName, color: "#b45309" },
]);

export interface CodeEditorHandle {
  goToLine: (line: number) => void;
}

const CodeEditor = forwardRef<
  CodeEditorHandle,
  { value: string; onChange: (v: string) => void; onSave?: () => void }
>(({ value, onChange, onSave }, ref) => {
  const cm = useRef<ReactCodeMirrorRef>(null);
  const saveRef = useRef(onSave);
  saveRef.current = onSave;

  useImperativeHandle(ref, () => ({
    goToLine(line: number) {
      const view = cm.current?.view;
      if (!view) return;
      const l = view.state.doc.line(Math.max(1, Math.min(line, view.state.doc.lines)));
      view.dispatch({
        selection: { anchor: l.from, head: l.to },
        effects: EditorView.scrollIntoView(l.from, { y: "center" }),
      });
      view.focus();
    },
  }));

  const extensions = useMemo(
    () => [
      StreamLanguage.define(stex),
      syntaxHighlighting(highlight),
      theme,
      EditorView.lineWrapping,
      keymap.of([
        {
          key: "Mod-s",
          preventDefault: true,
          run: () => {
            saveRef.current?.();
            return true;
          },
        },
      ]),
    ],
    []
  );

  return (
    <CodeMirror
      ref={cm}
      value={value}
      onChange={onChange}
      extensions={extensions}
      theme="none"
      height="100%"
      className="h-full"
      basicSetup={{ foldGutter: false, highlightActiveLine: true, autocompletion: false }}
    />
  );
});
CodeEditor.displayName = "CodeEditor";

export default CodeEditor;
