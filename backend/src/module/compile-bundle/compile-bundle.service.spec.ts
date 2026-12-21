import { FileKind } from '../files/entities/project-file.entity.js';
import { createBundle } from './compile-bundle.service.js';

describe('createBundle', () => {
  it('separates text from images and links to the images', () => {
    const bundle = createBundle('project-1', 'main.tex', [
      {
        path: 'main.tex',
        kind: FileKind.Text,
        content: 'Hello',
        storageKey: null,
      },
      {
        path: 'img/plot.png',
        kind: FileKind.Asset,
        content: '',
        storageKey: 'project-1/abc.png',
      },
    ]);
    expect(bundle).toEqual({
      mainFile: 'main.tex',
      files: [{ path: 'main.tex', content: 'Hello' }],
      assets: [
        { path: 'img/plot.png', url: '/projects/project-1/assets/abc.png' },
      ],
    });
  });
});
