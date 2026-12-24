export type SoundEvent =
  | 'ENGINE_START'
  | 'ENGINE_REV'
  | 'ACTION_SUCCESS'
  | 'ACTION_ERROR'
  | 'TICKET_REVEAL'
  | 'CELEBRATION';

export interface Tone {
  wave: OscillatorType;
  /** Seconds from the start of the sound. */
  at: number;
  duration: number;
  /** Frequencies in Hz, swept in order across the tone. */
  pitch: number[];
}

export type SoundSource =
  | { kind: 'synth'; tones: Tone[] }
  /** For licensed recordings: record the licence next to the file. */
  | { kind: 'file'; url: string; license: string };

export interface SoundAsset {
  label: string;
  cooldownMs: number;
  source: SoundSource;
}

const tone = (wave: OscillatorType, at: number, duration: number, ...pitch: number[]): Tone => ({
  wave,
  at,
  duration,
  pitch,
});

const synth = (...tones: Tone[]): SoundSource => ({ kind: 'synth', tones });

/** Original synthetic sounds for demonstration. None of them is a real motorcycle recording. */
export const SOUND_CATALOG: Record<SoundEvent, SoundAsset> = {
  ENGINE_START: {
    label: 'Encendido (sintético)',
    cooldownMs: 1500,
    source: synth(tone('sawtooth', 0, 1.4, 35, 70, 150, 75)),
  },
  ENGINE_REV: {
    label: 'Aceleración (sintética)',
    cooldownMs: 1000,
    source: synth(tone('sawtooth', 0, 0.8, 70, 260, 90), tone('square', 0, 0.8, 35, 130, 45)),
  },
  ACTION_SUCCESS: {
    label: 'Confirmación',
    cooldownMs: 300,
    source: synth(tone('sine', 0, 0.12, 660), tone('sine', 0.1, 0.18, 990)),
  },
  ACTION_ERROR: {
    label: 'Error',
    cooldownMs: 300,
    source: synth(tone('triangle', 0, 0.14, 220), tone('triangle', 0.15, 0.2, 165)),
  },
  TICKET_REVEAL: {
    label: 'Revelación de ticket',
    cooldownMs: 800,
    source: synth(tone('triangle', 0, 0.35, 330, 880), tone('sine', 0.3, 0.3, 1320)),
  },
  CELEBRATION: {
    label: 'Celebración',
    cooldownMs: 2000,
    source: synth(
      tone('triangle', 0, 0.18, 523),
      tone('triangle', 0.14, 0.18, 659),
      tone('triangle', 0.28, 0.18, 784),
      tone('triangle', 0.42, 0.45, 1047),
    ),
  },
};
