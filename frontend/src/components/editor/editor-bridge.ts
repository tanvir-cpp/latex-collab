import { StateEffect, StateField, type Extension } from "@codemirror/state";
import { Decoration, EditorView, type DecorationSet } from "@codemirror/view";
import type { Doc, Text } from "yjs";
import { createAnchor, resolveAnchor, type Anchor } from "./anchors";

export interface SelectionInfo {
  anchor: Anchor;
  quote: string;
}

export interface HighlightRequest {
  id: string;
  anchor: Anchor;
  isResolved: boolean;
}

export interface EditorBridge {
  readSelection: () => SelectionInfo | null;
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
