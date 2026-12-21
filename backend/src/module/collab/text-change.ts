export interface TextChange {
  index: number;
  deleteCount: number;
  insertText: string;
}

export function minimalChange(
  before: string,
  after: string,
): TextChange | null {
  if (before === after) {
    return null;
  }
  const shortest = Math.min(before.length, after.length);
  let start = 0;
  while (start < shortest && before[start] === after[start]) {
    start++;
  }
  let end = 0;
  while (
    end < shortest - start &&
    before[before.length - 1 - end] === after[after.length - 1 - end]
  ) {
    end++;
  }
  return {
    index: start,
    deleteCount: before.length - start - end,
    insertText: after.slice(start, after.length - end),
  };
}
