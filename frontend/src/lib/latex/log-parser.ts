export interface CompileProblem {
  severity: "error" | "warning";
  message: string;
  file: string | null;
  line: number | null;
}

const WRAP_WIDTH = 79;
const ERROR_LOOKAHEAD = 12;
const FATAL_SUMMARIES = ["==> Fatal error occurred", "Emergency stop."];

export function parseLog(log: string): CompileProblem[] {
  const lines = joinWrappedLines(log.split(/\r?\n/));
  const openFiles: (string | null)[] = [];
  const problems: CompileProblem[] = [];

  for (const [index, line] of lines.entries()) {
    const file = currentFile(openFiles);
    if (line.startsWith("! ")) {
      const problem = readError(lines, index, file);
      if (problem) {
        problems.push(problem);
      }
      continue;
    }
    const other = readWarning(line, file) ?? readBibliographyError(line);
    if (other) {
      problems.push(other);
      continue;
    }
    trackFiles(line, openFiles);
  }

  return removeDuplicates(problems);
}

function joinWrappedLines(lines: string[]) {
  const joined: string[] = [];
  let pending = "";
  for (const line of lines) {
    pending += line;
    if (line.length !== WRAP_WIDTH) {
      joined.push(pending);
      pending = "";
    }
  }
  return pending ? [...joined, pending] : joined;
}

function trackFiles(line: string, openFiles: (string | null)[]) {
  for (const [token, path] of line.matchAll(/\(([^\s()]*)|\)/g)) {
    if (token === ")") {
      openFiles.pop();
    } else {
      openFiles.push(path?.startsWith("./") ? path.slice(2) : null);
    }
  }
}

function currentFile(openFiles: (string | null)[]) {
  return openFiles.findLast((file) => file !== null) ?? null;
}

function readError(
  lines: string[],
  index: number,
  file: string | null,
): CompileProblem | null {
  const text = lines[index].slice(2).trim();
  if (FATAL_SUMMARIES.some((summary) => text.startsWith(summary))) {
    return null;
  }
  const context = lines
    .slice(index + 1, index + ERROR_LOOKAHEAD)
    .map((line) => /^l\.(\d+) ?(.*)$/.exec(line))
    .find((match) => match !== null);
  return {
    severity: "error",
    message: describeError(text, context?.[2] ?? ""),
    file,
    line: context ? Number(context[1]) : null,
  };
}

function describeError(text: string, source: string) {
  const missing = /File [`']([^']+)' not found/.exec(text)?.[1];
  if (missing && /\.(sty|cls)$/.test(missing)) {
    return `${missing} is not available in this compiler. Check the name, or use another package.`;
  }
  if (missing) {
    return `The file ${missing} was not found in this project.`;
  }
  if (text.startsWith("Undefined control sequence")) {
    const command = /(\\[A-Za-z@]+|\\.)\s*$/.exec(source)?.[1];
    return command
      ? `${command} is not a known command.`
      : "This line uses an unknown command.";
  }
  return text.replace(/^(LaTeX|Package \S+) Error: /, "");
}

function readWarning(line: string, file: string | null): CompileProblem | null {
  const text = /^(?:LaTeX|Package \S+) Warning: (.+)$/.exec(line)?.[1];
  if (!text) {
    return null;
  }
  const lineNumber = /on input line (\d+)/.exec(text)?.[1];
  return {
    severity: "warning",
    message: text.replace(/ on input line \d+\.?$/, ".").replace(/\.\.$/, "."),
    file,
    line: lineNumber ? Number(lineNumber) : null,
  };
}

function readBibliographyError(line: string): CompileProblem | null {
  const match = /^(.+)---line (\d+) of file (.+)$/.exec(line);
  if (!match) {
    return null;
  }
  const [, message, lineNumber, file] = match;
  return {
    severity: "error",
    message,
    file: file.replace(/^\.\//, "").trim(),
    line: Number(lineNumber),
  };
}

function removeDuplicates(problems: CompileProblem[]) {
  const seen = new Set<string>();
  return problems.filter((problem) => {
    const key = JSON.stringify(problem);
    return !seen.has(key) && seen.add(key);
  });
}
