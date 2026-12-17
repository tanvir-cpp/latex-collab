import { escapeLatex, newDocument } from './project-template.js';

describe('project template', () => {
  it('escapes characters that LaTeX treats as commands', () => {
    expect(escapeLatex('R&D 50% #1')).toBe(String.raw`R\&D 50\% \#1`);
    expect(escapeLatex(String.raw`a\b`)).toBe(String.raw`a\textbackslash{}b`);
  });

  it('puts the title and author in the document', () => {
    const document = newDocument('My_Report', 'Ada');
    expect(document).toContain(String.raw`\title{My\_Report}`);
    expect(document).toContain(String.raw`\author{Ada}`);
  });
});
