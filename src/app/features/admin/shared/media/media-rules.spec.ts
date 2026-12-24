import { fileProblem, MAX_BYTES, sizeProblem } from './media-rules';

describe('media rules', () => {
  const file = (name: string, type: string, size = 1000) => ({ name, type, size });

  it('accepts the three image types with a matching extension', () => {
    expect(fileProblem(file('a.JPG', 'image/jpeg'))).toBeNull();
    expect(fileProblem(file('a.png', 'image/png'))).toBeNull();
    expect(fileProblem(file('a.webp', 'image/webp'))).toBeNull();
  });

  it('rejects other types, mismatched extensions, empty and oversized files', () => {
    expect(fileProblem(file('a.svg', 'image/svg+xml'))).toContain('JPG');
    expect(fileProblem(file('a.png', 'image/jpeg'))).toContain('extensión');
    expect(fileProblem(file('a.png', 'image/png', 0))).toContain('vacío');
    expect(fileProblem(file('a.png', 'image/png', MAX_BYTES + 1))).toContain('10 MB');
  });

  it('limits side and pixel count', () => {
    expect(sizeProblem(5000, 4000)).toBeNull();
    expect(sizeProblem(10001, 10)).not.toBeNull();
    expect(sizeProblem(6000, 6000)).not.toBeNull();
  });
});
