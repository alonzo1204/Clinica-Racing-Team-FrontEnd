/**
 * Ignition sequence of the official logo, in start order. Each layer is the untouched raster seen
 * through a mask. With the official SVG, give its paths the same parts and delays.
 * Masks are percentages of the web crop (189,274)-(1734,806) of the 1920x1080 original.
 */
export interface LogoLayer {
  part: 'segment' | 'letters' | 'wordmark';
  delay: number;
  clip: string;
}

export const LOGO_LAYERS: LogoLayer[] = [
  {
    part: 'segment',
    delay: 0,
    clip: 'polygon(11.72% 12.41%, 11.72% 4.89%, 26.28% 4.89%, 27.44% 22.74%, 14.95% 35.34%, 11.72% 35.34%)',
  },
  {
    part: 'segment',
    delay: 110,
    clip: 'polygon(26.28% -2.63%, 42.46% -2.63%, 42.46% 22.74%, 27.44% 22.74%, 26.28% 4.89%)',
  },
  {
    part: 'segment',
    delay: 220,
    clip: 'polygon(42.46% -2.63%, 59.35% -2.63%, 55.34% 19.92%, 42.46% 19.92%)',
  },
  {
    part: 'segment',
    delay: 330,
    clip: 'polygon(59.35% -2.63%, 76.12% -2.63%, 76.12% 8.65%, 68.35% 27.44%, 54.11% 27.44%, 55.34% 19.92%)',
  },
  {
    part: 'segment',
    delay: 440,
    clip: 'polygon(76.12% -2.63%, 91.33% -2.63%, 91.33% 34.96%, 68.35% 34.96%, 68.35% 27.44%, 76.12% 8.65%)',
  },
  {
    part: 'segment',
    delay: 550,
    clip: 'polygon(80.97% 49.06%, 93.27% 40.6%, 101.04% 40.6%, 101.04% 72.56%, 85.83% 72.56%)',
  },
  {
    part: 'letters',
    delay: 660,
    clip: 'polygon(-2.52% 35.9%, 101.04% 35.9%, 101.04% 40.6%, 93.27% 40.6%, 80.97% 49.06%, 85.83% 72.56%, 101.04% 72.56%, 101.04% 89.47%, -2.52% 89.47%)',
  },
  {
    part: 'wordmark',
    delay: 1060,
    clip: 'polygon(-2.52% 89.47%, 101.04% 89.47%, 101.04% 106.39%, -2.52% 106.39%)',
  },
];
