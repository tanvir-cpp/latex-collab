import { parseLog } from "./log-parser";

describe("parseLog", () => {
  it("finds the command, file and line of an error", () => {
    const log = String.raw`(./main.tex
(/texlive/texmf-dist/tex/latex/base/article.cls
Document Class: article 2025/01/22
) (./main.aux)
(./chapters/one.tex
! Undefined control sequence.
l.5 \badcommand

!  ==> Fatal error occurred, no output PDF file produced!`;
    expect(parseLog(log)).toEqual([
      {
        severity: "error",
        message: String.raw`\badcommand is not a known command.`,
        file: "chapters/one.tex",
        line: 5,
      },
    ]);
  });

  it("returns to the outer file when an input file closes", () => {
    const log = String.raw`(./main.tex (./chapters/one.tex)
! Missing $ inserted.
<inserted text>
                $
l.8 x^
      2`;
    expect(parseLog(log)[0]).toMatchObject({ file: "main.tex", line: 8 });
  });

  it("explains a missing package", () => {
    const log = String.raw`(./main.tex
! LaTeX Error: File ${"`"}nothere.sty' not found.

l.3 \begin
          {document}
! Emergency stop.`;
    const problems = parseLog(log);
    expect(problems).toHaveLength(1);
    expect(problems[0].message).toContain("nothere.sty is not available");
  });

  it("explains a missing image", () => {
    const log =
      "(./main.tex\n! LaTeX Error: File `plot.png' not found.\n\nl.4 \\includegraphics{plot.png}";
    expect(parseLog(log)[0].message).toBe(
      "The file plot.png was not found in this project.",
    );
  });

  it("reads warnings once, even when they are wrapped", () => {
    const warning =
      "LaTeX Warning: Citation `a-rather-long-citation-key-used-in-this-test' on page 1 undefined on input line 12.";
    const wrapped = `${warning.slice(0, 79)}\n${warning.slice(79)}`;
    expect(parseLog(`(./main.tex\n${wrapped}\n\n${wrapped}`)).toEqual([
      {
        severity: "warning",
        message:
          "Citation `a-rather-long-citation-key-used-in-this-test' on page 1 undefined.",
        file: "main.tex",
        line: 12,
      },
    ]);
  });

  it("reads errors in bibliography files", () => {
    expect(
      parseLog('I was expecting a "," or a "}"---line 3 of file refs.bib'),
    ).toMatchObject([{ severity: "error", file: "refs.bib", line: 3 }]);
  });
});
