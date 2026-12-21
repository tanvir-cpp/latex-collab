import { setDiagnostics, type Diagnostic } from "@codemirror/lint";
import type { Text } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import type { CompileProblem } from "@/lib/latex/log-parser";

function lineAt(document: Text, line: number) {
  return document.line(Math.min(Math.max(line, 1), document.lines));
}

export function goToLine(view: EditorView, line: number) {
  const { from } = lineAt(view.state.doc, line);
  view.dispatch({
    selection: { anchor: from },
    effects: EditorView.scrollIntoView(from, { y: "center" }),
  });
  view.focus();
}

export function showProblems(view: EditorView, problems: CompileProblem[]) {
  const diagnostics = problems.flatMap((problem): Diagnostic[] => {
    if (problem.line === null) {
      return [];
    }
    const { from, to } = lineAt(view.state.doc, problem.line);
    return [{ from, to, severity: problem.severity, message: problem.message }];
  });
  view.dispatch(setDiagnostics(view.state, diagnostics));
}
