import { minimalChange } from './text-change.js';

function apply(before: string, change: ReturnType<typeof minimalChange>) {
  if (!change) {
    return before;
  }
  return (
    before.slice(0, change.index) +
    change.insertText +
    before.slice(change.index + change.deleteCount)
  );
}

describe('minimalChange', () => {
  it('finds nothing to do for equal text', () => {
    expect(minimalChange('same', 'same')).toBeNull();
  });

  it('changes only the middle', () => {
    expect(minimalChange('Hello big world', 'Hello small world')).toEqual({
      index: 6,
      deleteCount: 3,
      insertText: 'small',
    });
  });

  it.each([
    ['', 'new'],
    ['old', ''],
    ['abc', 'abcabc'],
    ['aaa', 'aa'],
    ['line one\nline two\n', 'line one\nline 2\nline two\n'],
    ['x', 'y'],
  ])('turns %j into %j', (before, after) => {
    expect(apply(before, minimalChange(before, after))).toBe(after);
  });
});
