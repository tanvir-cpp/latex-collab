import { explanationOf, extractCode } from "./ai-format";

describe("ai answers", () => {
  const answer =
    "```latex\n\\section{Fixed}\nText\n```\nThe brace was missing.";

  it("takes the LaTeX out of a code block", () => {
    expect(extractCode(answer)).toBe("\\section{Fixed}\nText");
  });

  it("accepts a block without a language", () => {
    expect(extractCode("```\nx^2\n```")).toBe("x^2");
  });

  it("finds nothing when there is no block", () => {
    expect(extractCode("Just words.")).toBeNull();
  });

  it("keeps the explanation without the code", () => {
    expect(explanationOf(answer)).toBe("The brace was missing.");
  });
});
