import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ExperiencePreferencesService } from '@core/experience/experience-preferences';
import { AnimatedLogo } from './animated-logo';
import { BrandLoader } from './brand-loader';
import { CrtButton } from './button';
import { ExperienceControls } from './experience-controls';
import { LOGO_LAYERS } from './logo-layers';
import { Reveal } from './reveal';
import { ToastService } from './toast';

describe('BrandLoader', () => {
  it('is indeterminate without real progress and reports the given value otherwise', async () => {
    const fixture = TestBed.createComponent(BrandLoader);
    await fixture.whenStable();
    const bar = () => fixture.nativeElement.querySelector('[role="progressbar"]') as HTMLElement;
    expect(bar().hasAttribute('aria-valuenow')).toBe(false);

    fixture.componentRef.setInput('progress', 0.42);
    await fixture.whenStable();
    expect(bar().getAttribute('aria-valuenow')).toBe('42');
  });
});

describe('AnimatedLogo', () => {
  it('announces the logo once and masks the same official image', async () => {
    const fixture = TestBed.createComponent(AnimatedLogo);
    await fixture.whenStable();
    const images = [...fixture.nativeElement.querySelectorAll('img')] as HTMLImageElement[];

    expect(images).toHaveLength(LOGO_LAYERS.length + 1);
    expect(images.filter((image) => image.alt)).toHaveLength(1);
    expect(new Set(images.map((image) => image.getAttribute('src'))).size).toBe(1);
  });
});

describe('CrtButton', () => {
  @Component({
    imports: [CrtButton],
    template: `<button appCrtButton type="button" [loading]="loading()">Ir</button>`,
  })
  class Host {
    readonly loading = signal(false);
  }

  it('is disabled and busy while loading', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.loading.set(true);
    await fixture.whenStable();
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
  });
});

describe('ExperienceControls', () => {
  it('switches to Street Mode and offers no audio controls', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ExperienceControls);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLInputElement>('input[value="street"]')?.click();

    expect(TestBed.inject(ExperiencePreferencesService).mode()).toBe('street');
    expect(root.querySelector('[aria-label="Sonido"], input[type="range"]')).toBeNull();
    localStorage.clear();
  });
});

describe('Reveal', () => {
  @Component({ imports: [Reveal], template: '<div appReveal>x</div>' })
  class Host {}

  it('disconnects its observer on destroy', async () => {
    const disconnect = vi.fn();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe = vi.fn();
        disconnect = disconnect;
      },
    );
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    fixture.destroy();

    expect(disconnect).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe('ToastService', () => {
  it('dismisses confirmations on its own and keeps errors', () => {
    vi.useFakeTimers();
    const toasts = TestBed.inject(ToastService);
    toasts.show('ok');
    toasts.show('mal', 'danger');
    vi.advanceTimersByTime(10_000);

    expect(toasts.toasts().map((toast) => toast.message)).toEqual(['mal']);
    vi.useRealTimers();
  });
});
