import { splitMessage } from "./chat-format";

describe("splitMessage", () => {
  it("keeps plain text as one piece", () => {
    expect(splitMessage("hello there", [])).toEqual([
      { type: "text", value: "hello there" },
    ]);
  });

  it("finds math between dollar signs", () => {
    expect(splitMessage("Is $x^2 + 1$ right?", [])).toEqual([
      { type: "text", value: "Is " },
      { type: "math", value: "x^2 + 1" },
      { type: "text", value: " right?" },
    ]);
  });

  it("finds mentions of members and the assistant", () => {
    expect(
      splitMessage("@Ada Lovelace and @ai please look", ["Ada Lovelace"]),
    ).toEqual([
      { type: "mention", value: "@Ada Lovelace", isAssistant: false },
      { type: "text", value: " and " },
      { type: "mention", value: "@ai", isAssistant: true },
      { type: "text", value: " please look" },
    ]);
  });

  it("does not treat an email address or a longer word as a mention", () => {
    expect(splitMessage("mail me@ai.com, @airport", [])).toEqual([
      { type: "text", value: "mail me@ai.com, @airport" },
    ]);
  });

  it("does not look for mentions inside math", () => {
    expect(splitMessage("$a @ai b$", [])).toEqual([
      { type: "math", value: "a @ai b" },
    ]);
  });
});
