import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ExperiencePreferencesService, PREFERENCES_KEY } from './experience-preferences';

function fakeMatchMedia(matches: boolean) {
  let listener: (() => void) | null = null;
  const query = {
    matches,
    addEventListener: vi.fn((_: string, fn: () => void) => (listener = fn)),
    removeEventListener: vi.fn(),
  };
  vi.stubGlobal('matchMedia', () => query);
  window.matchMedia = () => query as unknown as MediaQueryList;
  return { query, change: (value: boolean) => ((query.matches = value), listener?.()) };
}

function create() {
  const service = TestBed.inject(ExperiencePreferencesService);
  TestBed.tick();
  return service;
}

describe('ExperiencePreferencesService', () => {
  const original = window.matchMedia;
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    window.matchMedia = original;
    vi.unstubAllGlobals();
  });

  it('starts in Racing Mode and writes nothing', () => {
    const service = create();

    expect(service.mode()).toBe('racing');
    expect(localStorage.length).toBe(0);
  });

  it('persists choices and applies them to the document', () => {
    const service = create();
    service.setMode('street');
    TestBed.tick();

    expect(JSON.parse(localStorage.getItem(PREFERENCES_KEY) ?? 'null')).toEqual({
      mode: 'street',
      reduceMotion: false,
    });
    expect(document.documentElement.dataset['motion']).toBe('light');
  });

  it('restores valid stored values and ignores the rest', () => {
    localStorage.setItem(
      PREFERENCES_KEY,
      '{"mode":"street","reduceMotion":"yes","soundEnabled":1}',
    );
    const service = create();

    expect(service.mode()).toBe('street');
    expect(service.userReducedMotion()).toBe(false);
  });

  it('survives corrupt storage', () => {
    localStorage.setItem(PREFERENCES_KEY, 'not json');

    expect(create().mode()).toBe('racing');
  });

  it('lets the system reduced motion setting win, follows changes and unsubscribes', () => {
    const media = fakeMatchMedia(true);
    const service = create();
    expect(service.motionLevel()).toBe('none');

    media.change(false);
    expect(service.motionLevel()).toBe('full');
    service.setReducedMotion(true);
    expect(service.motionLevel()).toBe('none');

    TestBed.resetTestingModule();
    expect(media.query.removeEventListener).toHaveBeenCalled();
  });

  it('touches no browser storage on the server', () => {
    const read = vi.spyOn(Storage.prototype, 'getItem');
    const write = vi.spyOn(Storage.prototype, 'setItem');
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    create().setMode('street');

    expect(read).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});
