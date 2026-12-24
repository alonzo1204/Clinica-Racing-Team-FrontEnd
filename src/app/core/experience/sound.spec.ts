import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ExperiencePreferencesService } from './experience-preferences';
import { AUDIO_CONTEXT, SoundService } from './sound';

@Component({ template: '' })
class Page {}

const param = () => ({
  value: 0,
  setValueAtTime: vi.fn(),
  linearRampToValueAtTime: vi.fn(),
  exponentialRampToValueAtTime: vi.fn(),
});

function fakeContext() {
  const node = () => ({
    gain: param(),
    frequency: param(),
    connect: vi.fn((next: unknown) => next),
    disconnect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  });
  return {
    state: 'running',
    currentTime: 0,
    destination: {},
    createGain: vi.fn(node),
    createOscillator: vi.fn(node),
    resume: vi.fn(),
    close: vi.fn(() => Promise.resolve()),
  };
}

function setup() {
  const context = fakeContext();
  const factory = vi.fn(() => context as unknown as AudioContext);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: '**', component: Page }]),
      { provide: AUDIO_CONTEXT, useValue: factory },
    ],
  });
  const preferences = TestBed.inject(ExperiencePreferencesService);
  TestBed.tick();
  return { context, factory, preferences, sound: TestBed.inject(SoundService) };
}

describe('SoundService', () => {
  beforeEach(() => localStorage.clear());

  it('is silent and creates no audio context until the user enables it', async () => {
    const { sound, factory } = setup();

    expect(await sound.play('ENGINE_START')).toBe(false);
    expect(factory).not.toHaveBeenCalled();
  });

  it('plays after explicit activation and rate limits repeats', async () => {
    const { sound, context, preferences } = setup();
    await sound.toggle();

    expect(preferences.soundEnabled()).toBe(true);
    expect(context.createOscillator).toHaveBeenCalledTimes(2);
    expect(await sound.play('ACTION_SUCCESS')).toBe(false);
  });

  it('releases the context when muted', async () => {
    const { sound, context } = setup();
    await sound.toggle();
    await sound.toggle();

    expect(context.close).toHaveBeenCalled();
    expect(await sound.play('CELEBRATION')).toBe(false);
  });

  it('stays silent in administration', async () => {
    const { sound, preferences } = setup();
    preferences.setSoundEnabled(true);
    await TestBed.inject(Router).navigateByUrl('/admin/login');

    expect(await sound.play('ENGINE_REV')).toBe(false);
  });
});
