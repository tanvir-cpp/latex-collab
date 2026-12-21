import { StateEffect, StateField, type Extension } from "@codemirror/state";
import { Decoration, EditorView, type DecorationSet } from "@codemirror/view";
import type { Doc, Text } from "yjs";
import { createAnchor, resolveAnchor, type Anchor } from "./anchors";

export interface SelectionInfo {
  anchor: Anchor;
  quote: string;
}

export interface AnchoredText {
  anchor: Anchor;
  text: string;
}

export const MAX_AI_TEXT = 8000;

export interface HighlightRequest {
  id: string;
  anchor: Anchor;
  isResolved: boolean;
}

export interface EditorBridge {
  readSelection: () => SelectionInfo | null;
  readSelectedText: () => AnchoredText | null;
  readAround: (line: number, radius: number) => AnchoredText | null;
  replace: (anchor: Anchor, text: string) => boolean;
  insertAtCursor: (text: string) => void;
  locate: (anchor: Anchor) => boolean;
  highlight: (requests: HighlightRequest[]) => void;
  reveal: (anchor: Anchor) => void;
}

interface Highlight {
  from: number;
  to: number;
  isResolved: boolean;
}

const setHighlights = StateEffect.define<Highlight[]>();

const activeMark = Decoration.mark({ class: "cm-comment" });
const resolvedMark = Decoration.mark({
  class: "cm-comment cm-comment-resolved",
});

const highlightField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decorations, transaction) {
    const mapped = decorations.map(transaction.changes);
    for (const effect of transaction.effects) {
      if (effect.is(setHighlights)) {
        return Decoration.set(
          effect.value
            .toSorted((first, second) => first.from - second.from)
            .map(({ from, to, isResolved }) =>
              (isResolved ? resolvedMark : activeMark).range(from, to),
            ),
        );
      }
    }
    return mapped;
  },
  provide: (field) => EditorView.decorations.from(field),
});

const highlightTheme = EditorView.baseTheme({
  ".cm-comment": { backgroundColor: "#f6c85f55", borderRadius: "2px" },
  ".cm-comment-resolved": { backgroundColor: "#d8dfe688" },
});

export const commentHighlights: Extension = [highlightField, highlightTheme];

export function createBridge(
  view: EditorView,
  document: Doc,
  text: Text,
): EditorBridge {
  return {
    readSelection() {
      const { from, to } = view.state.selection.main;
      if (from === to) {
        return null;
      }
      return {
        anchor: createAnchor(text, { from, to }),
        quote: view.state.sliceDoc(from, to).slice(0, 300),
      };
    },
    readSelectedText() {
      const { from, to } = view.state.selection.main;
      const length = to - from;
      if (length === 0 || length > MAX_AI_TEXT) {
        return null;
      }
      return {
        anchor: createAnchor(text, { from, to }),
        text: view.state.sliceDoc(from, to),
      };
    },
    readAround(line, radius) {
      const { doc } = view.state;
      const first = doc.line(Math.min(Math.max(line - radius, 1), doc.lines));
      const last = doc.line(Math.min(line + radius, doc.lines));
      if (last.to - first.from > MAX_AI_TEXT || last.to === first.from) {
        return null;
      }
      return {
        anchor: createAnchor(text, { from: first.from, to: last.to }),
        text: doc.sliceString(first.from, last.to),
      };
    },
    replace(anchor, replacement) {
      const range = resolveAnchor(document, anchor);
      if (!range) {
        return false;
      }
      view.dispatch({
        changes: { ...range, insert: replacement },
        selection: { anchor: range.from + replacement.length },
        scrollIntoView: true,
      });
      return true;
    },
    insertAtCursor(insertion) {
      const { from, to } = view.state.selection.main;
      view.dispatch({
        changes: { from, to, insert: insertion },
        selection: { anchor: from + insertion.length },
        scrollIntoView: true,
      });
      view.focus();
    },
    locate(anchor) {
      return resolveAnchor(document, anchor) !== null;
    },
    highlight(requests) {
      const highlights: Highlight[] = [];
      for (const { anchor, isResolved } of requests) {
        const range = resolveAnchor(document, anchor);
        if (range) {
          highlights.push({ ...range, isResolved });
        }
      }
      view.dispatch({ effects: setHighlights.of(highlights) });
    },
    reveal(anchor) {
      const range = resolveAnchor(document, anchor);
      if (!range) {
        return;
      }
      view.dispatch({
        selection: { anchor: range.from, head: range.to },
        effects: EditorView.scrollIntoView(range.from, { y: "center" }),
      });
      view.focus();
    },
  };
}
