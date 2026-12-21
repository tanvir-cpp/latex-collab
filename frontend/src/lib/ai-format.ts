const CODE_BLOCK = /```(?:latex|tex)?[ \t]*\r?\n([\s\S]*?)\r?\n?```/;

export function extractCode(answer: string) {
  return CODE_BLOCK.exec(answer)?.[1] ?? null;
}

export function explanationOf(answer: string) {
  return answer.replace(CODE_BLOCK, "").trim();
}
