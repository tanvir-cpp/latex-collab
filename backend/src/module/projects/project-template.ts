const SPECIAL_CHARACTERS: Record<string, string> = {
  '\\': String.raw`\textbackslash{}`,
  '{': String.raw`\{`,
  '}': String.raw`\}`,
  $: String.raw`\$`,
  '&': String.raw`\&`,
  '#': String.raw`\#`,
  '%': String.raw`\%`,
  _: String.raw`\_`,
  '^': String.raw`\textasciicircum{}`,
  '~': String.raw`\textasciitilde{}`,
};

export function escapeLatex(text: string) {
  return text.replace(
    /[\\{}$&#%_^~]/g,
    (character) => SPECIAL_CHARACTERS[character],
  );
}

export function newDocument(title: string, author: string) {
  return String.raw`\documentclass{article}
\usepackage{amsmath}
\usepackage{graphicx}
\title{${escapeLatex(title)}}
\author{${escapeLatex(author)}}
\begin{document}
\maketitle

\section{Introduction}
Start writing here.

\end{document}
`;
}
