/** Mirrors the backend defaults; the server validates every file again. */
export const MAX_BYTES = 10 * 1024 * 1024;
export const MAX_DIMENSION = 10_000;
export const MAX_PIXELS = 25_000_000;

const TYPES: Record<string, RegExp> = {
  'image/jpeg': /\.jpe?g$/i,
  'image/png': /\.png$/i,
  'image/webp': /\.webp$/i,
};

export function fileProblem(file: { name: string; type: string; size: number }): string | null {
  const extension = TYPES[file.type];
  if (!extension) return 'Solo se admiten imágenes JPG, PNG o WebP.';
  if (!extension.test(file.name)) return 'La extensión no coincide con el tipo de archivo.';
  if (!file.size) return 'El archivo está vacío.';
  if (file.size > MAX_BYTES) return 'El archivo supera 10 MB.';
  return null;
}

export function sizeProblem(width: number, height: number): string | null {
  return Math.max(width, height) > MAX_DIMENSION || width * height > MAX_PIXELS
    ? 'La imagen supera las dimensiones permitidas (10 000 px de lado, 25 megapíxeles).'
    : null;
}

export const fileSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
