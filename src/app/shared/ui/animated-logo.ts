import { booleanAttribute, Component, input } from '@angular/core';
import { LOGO_LAYERS } from './logo-layers';

/**
 * Official logo with an ignition sequence: tachometer segments, CRT letters, wordmark. Pixels are
 * never redrawn and the last frame is the complete original. Street Mode and reduced motion show
 * it static. Recreate the component to replay.
 */
@Component({
  selector: 'app-animated-logo',
  host: { '[class]': "'logo logo--' + size()", '[class.logo--animated]': 'animated()' },
  templateUrl: './animated-logo.html',
  styleUrl: './animated-logo.scss',
})
export class AnimatedLogo {
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly animated = input(true, { transform: booleanAttribute });
  /** Empty when the name is already announced next to it. */
  readonly alt = input('Clínica Racing Team');

  protected readonly layers = LOGO_LAYERS;
  protected readonly srcset = [320, 640, 1280]
    .map((width) => `assets/branding/logo-crt-${width}.webp ${width}w`)
    .join(', ');
  protected readonly sizes = {
    sm: '10rem',
    md: '20rem',
    lg: '(min-width: 48rem) 40rem, 84vw',
  };
}
