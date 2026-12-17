import { isSafePath, isTextPath } from './file-path.js';

describe('file paths', () => {
  it.each(['main.tex', 'chapters/one.tex', 'img/plot-2.final.png'])(
    'accepts %s',
    (path) => expect(isSafePath(path)).toBe(true),
  );

  it.each([
    '../secret.tex',
    '/etc/passwd.txt',
    'a/../b.tex',
    'a//b.tex',
    'a\\b.tex',
    'folder.tex/file.tex',
    '.env.txt',
    'noending',
    'a..tex',
    '',
    42,
  ])('refuses %s', (path) => expect(isSafePath(path)).toBe(false));

  it('knows which files are text', () => {
    expect(isTextPath('refs.BIB')).toBe(true);
    expect(isTextPath('logo.png')).toBe(false);
  });
});
