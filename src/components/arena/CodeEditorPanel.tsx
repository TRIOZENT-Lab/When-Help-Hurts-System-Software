"use client";

import { cpp } from "@codemirror/lang-cpp";
import { java } from "@codemirror/lang-java";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { tags as t } from "@lezer/highlight";
import { createTheme } from "@uiw/codemirror-themes";
import CodeMirror from "@uiw/react-codemirror";
import { Lock } from "lucide-react";
import { LANGUAGES } from "@/data/demo-missions";
import type { MissionFile } from "@/types/mission";

const theme = createTheme({
  theme: "dark",
  settings: {
    background: "#0a0e1a",
    foreground: "#d5dcf0",
    caret: "#5b8cff",
    selection: "#27386b",
    selectionMatch: "#27386b",
    lineHighlight: "#111833",
    gutterBackground: "#0a0e1a",
    gutterForeground: "#4b5878",
    gutterBorder: "transparent",
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  },
  styles: [
    { tag: [t.keyword, t.operatorKeyword, t.modifier], color: "#a78bfa" },
    { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "#5b8cff" },
    { tag: [t.string, t.special(t.string)], color: "#3ddc97" },
    { tag: [t.number, t.bool, t.null], color: "#ffb454" },
    { tag: [t.comment, t.lineComment, t.blockComment], color: "#5f6b88", fontStyle: "italic" },
    { tag: [t.className, t.typeName], color: "#3ad6e0" },
    { tag: [t.operator, t.punctuation], color: "#8f9bb8" },
  ],
});

function extensionsFor(lang: MissionFile["language"]) {
  switch (lang) {
    case "javascript": return [javascript()];
    case "python": return [python()];
    case "java": return [java()];
    case "cpp": return [cpp()];
    default: return [];
  }
}

interface Props {
  file: MissionFile;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}

export default function CodeEditorPanel({ file, value, onChange, disabled }: Props) {
  const readOnly = file.readOnly || disabled;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-line px-4 py-2 text-xs text-fg-muted">
        <span className="font-mono text-fg">{file.path}</span>
        <span className="flex items-center gap-3">
          <span className="chip">{LANGUAGES.find((l) => l.id === file.language)?.label ?? "Markdown"}</span>
          {readOnly && <span className="chip"><Lock className="h-3 w-3" aria-hidden /> {file.readOnly ? "Read-only" : "Locked"}</span>}
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto" aria-label={`Code editor for ${file.path}`}>
        <CodeMirror
          value={value}
          height="100%"
          theme={theme}
          extensions={extensionsFor(file.language)}
          readOnly={readOnly}
          editable={!readOnly}
          onChange={onChange}
          basicSetup={{ lineNumbers: true, foldGutter: false, highlightActiveLine: true }}
          style={{ fontSize: 13, height: "100%" }}
        />
      </div>
    </div>
  );
}
