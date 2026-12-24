import { SoundAsset } from './sound-catalog';

/** Loaded on demand, only once the user has enabled sound. */
const buffers = new Map<string, Promise<AudioBuffer>>();

export interface Playback {
  stop(): void;
}

export async function startSound(
  context: AudioContext,
  { source }: SoundAsset,
  volume: number,
): Promise<Playback> {
  const output = context.createGain();
  output.gain.value = volume * 0.3;
  output.connect(context.destination);
  const nodes: AudioScheduledSourceNode[] = [];

  if (source.kind === 'file') {
    let buffer = buffers.get(source.url);
    if (!buffer) {
      buffer = fetch(source.url)
        .then((response) => response.arrayBuffer())
        .then((data) => context.decodeAudioData(data));
      buffers.set(source.url, buffer);
    }
    const node = context.createBufferSource();
    node.buffer = await buffer;
    node.connect(output);
    node.start();
    nodes.push(node);
  } else {
    const now = context.currentTime;
    for (const { wave, at, duration, pitch } of source.tones) {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      const start = now + at;
      oscillator.type = wave;
      pitch.forEach((hz, i) => {
        const time = start + (duration * i) / Math.max(1, pitch.length - 1);
        if (i === 0) oscillator.frequency.setValueAtTime(hz, time);
        else oscillator.frequency.exponentialRampToValueAtTime(hz, time);
      });
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(1, start + 0.02);
      envelope.gain.linearRampToValueAtTime(0, start + duration);
      oscillator.connect(envelope).connect(output);
      oscillator.start(start);
      oscillator.stop(start + duration);
      nodes.push(oscillator);
    }
  }

  return {
    stop: () => {
      output.disconnect();
      for (const node of nodes) node.stop();
    },
  };
}
