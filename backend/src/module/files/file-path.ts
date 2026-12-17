import { registerDecorator } from 'class-validator';

const MAX_LENGTH = 200;
const FOLDER = /^[A-Za-z0-9_-]+$/;
const FILE_NAME = /^[A-Za-z0-9_-][A-Za-z0-9_.-]*\.[A-Za-z]+$/;
const TEXT_EXTENSIONS = ['tex', 'bib', 'bst', 'cls', 'sty', 'txt'];

export function isSafePath(path: unknown): path is string {
  if (typeof path !== 'string' || path.length > MAX_LENGTH) {
    return false;
  }
  const folders = path.split('/');
  const name = folders.pop() ?? '';
  return (
    folders.every((folder) => FOLDER.test(folder)) &&
    FILE_NAME.test(name) &&
    !name.includes('..')
  );
}

export function extensionOf(path: string) {
  return path.slice(path.lastIndexOf('.') + 1).toLowerCase();
}

export function isTextPath(path: string) {
  return TEXT_EXTENSIONS.includes(extensionOf(path));
}

export function IsSafePath() {
  return (target: object, propertyName: string) =>
    registerDecorator({
      name: 'isSafePath',
      target: target.constructor,
      propertyName,
      validator: {
        validate: isSafePath,
        defaultMessage: () =>
          'Use letters, numbers, - and _ in the path, with a file ending such as .tex',
      },
    });
}
