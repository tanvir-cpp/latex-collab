import { indentWithTab } from "@codemirror/commands";
import { StreamLanguage } from "@codemirror/language";
import { stex } from "@codemirror/legacy-modes/mode/stex";
import { EditorState, Prec, type Extension } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { basicSetup } from "codemirror";
import { commentHighlights } from "./editor-bridge";
import { yCollab, yUndoManagerKeymap } from "y-codemirror.next";
import type { Awareness } from "y-protocols/awareness";
import type { Text } from "yjs";

const theme = EditorView.theme({
  "&": { height: "100%", fontSize: "14px" },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: "var(--font-geist-mono)", lineHeight: "1.6" },
  ".cm-gutters": {
    backgroundColor: "var(--color-surface)",
    borderRight: "1px solid var(--color-line)",
    color: "var(--color-muted)",
  },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "#0b6b6b0d" },
});

interface EditorSetup {
  text: Text;
  awareness: Awareness | null;
  canWrite: boolean;
  label: string;
}

export function editorExtensions({
  text,
  awareness,
  canWrite,
  label,
}: EditorSetup): Extension {
  return [
    Prec.high(keymap.of([...yUndoManagerKeymap, indentWithTab])),
    basicSetup,
    StreamLanguage.define(stex),
    EditorView.lineWrapping,
    EditorState.readOnly.of(!canWrite),
    EditorView.contentAttributes.of({ "aria-label": label }),
    yCollab(text, awareness),
    commentHighlights,
    theme,
  ];
}
