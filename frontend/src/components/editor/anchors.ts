import {
  createAbsolutePositionFromRelativePosition,
  createRelativePositionFromJSON,
  createRelativePositionFromTypeIndex,
  relativePositionToJSON,
  type Doc,
  type Text,
} from "yjs";

export interface Anchor {
  start: string;
  end: string;
}

export interface TextRange {
  from: number;
  to: number;
}

export function createAnchor(text: Text, { from, to }: TextRange): Anchor {
  const encode = (index: number, assoc: number) =>
    JSON.stringify(
      relativePositionToJSON(
        createRelativePositionFromTypeIndex(text, index, assoc),
      ),
    );
  return { start: encode(from, 0), end: encode(to, -1) };
}

export function resolveAnchor(document: Doc, anchor: Anchor): TextRange | null {
  const from = resolvePosition(document, anchor.start);
  const to = resolvePosition(document, anchor.end);
  if (from === null || to === null || to <= from) {
    return null;
  }
  return { from, to };
}

function resolvePosition(document: Doc, encoded: string) {
  try {
    const position = createAbsolutePositionFromRelativePosition(
      createRelativePositionFromJSON(JSON.parse(encoded)),
      document,
    );
    return position?.index ?? null;
  } catch {
    return null;
  }
}
