import { Doc } from "yjs";
import { createAnchor, resolveAnchor } from "./anchors";

function setup(initial: string) {
  const document = new Doc();
  const text = document.getText("content");
  text.insert(0, initial);
  return { document, text };
}

describe("comment anchors", () => {
  it("finds the same words again", () => {
    const { document, text } = setup("The quick brown fox");
    const anchor = createAnchor(text, { from: 4, to: 9 });
    expect(resolveAnchor(document, anchor)).toEqual({ from: 4, to: 9 });
  });

  it("moves when someone types before the text", () => {
    const { document, text } = setup("The quick brown fox");
    const anchor = createAnchor(text, { from: 4, to: 9 });
    text.insert(0, "Yesterday: ");
    expect(resolveAnchor(document, anchor)).toEqual({ from: 15, to: 20 });
  });

  it("stays put when someone types after the text", () => {
    const { document, text } = setup("The quick brown fox");
    const anchor = createAnchor(text, { from: 4, to: 9 });
    text.insert(19, " jumps");
    expect(resolveAnchor(document, anchor)).toEqual({ from: 4, to: 9 });
  });

  it("grows when text is added inside it", () => {
    const { document, text } = setup("The quick brown fox");
    const anchor = createAnchor(text, { from: 4, to: 15 });
    text.insert(9, " and clever");
    expect(resolveAnchor(document, anchor)).toEqual({ from: 4, to: 26 });
  });

  it("is lost when the commented text is deleted", () => {
    const { document, text } = setup("The quick brown fox");
    const anchor = createAnchor(text, { from: 4, to: 9 });
    text.delete(3, 8);
    expect(resolveAnchor(document, anchor)).toBeNull();
  });

  it("is lost when the stored anchor is damaged", () => {
    const { document } = setup("text");
    expect(resolveAnchor(document, { start: "nope", end: "{}" })).toBeNull();
  });
});
