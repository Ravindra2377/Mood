import type { AmbientSoundId } from '@/features/unwind/exercises';

/**
 * Self-contained Web Audio API procedural soundscape generator for SOUL Meditation.
 * Produces smooth, non-looping-click rain, ocean waves, forest wind, and warm harmonic drone.
 */
class WebAmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeOscillators: OscillatorNode[] = [];
  private activeSources: AudioBufferSourceNode[] = [];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    // Pink-ish warm noise via Paul Kellet filter
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.11;
    }
    return buffer;
  }

  private teardownImmediate() {
    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // ignore
      }
    }
    for (const osc of this.activeOscillators) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // ignore
      }
    }
    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeSources = [];
    this.activeOscillators = [];
    this.activeNodes = [];
    this.masterGain = null;
  }

  start(sound: AmbientSoundId, volume = 0.35): boolean {
    this.teardownImmediate();
    if (sound === 'silence') return true;

    const ctx = this.ensureContext();
    if (!ctx) return false;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(Math.max(0.01, volume), ctx.currentTime + 0.7);
    master.connect(ctx.destination);
    this.masterGain = master;
    this.activeNodes.push(master);

    if (sound === 'rain' || sound === 'ocean' || sound === 'forest') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 5);
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      if (sound === 'rain') {
        filter.type = 'bandpass';
        filter.frequency.value = 950;
        filter.Q.value = 0.6;
      } else if (sound === 'ocean') {
        filter.type = 'lowpass';
        filter.frequency.value = 380;
        filter.Q.value = 0.8;

        // Slow 8-second wave swell LFO
        const waveGain = ctx.createGain();
        waveGain.gain.value = 0.55;
        const lfo = ctx.createOscillator();
        const lfoDepth = ctx.createGain();
        lfo.frequency.value = 0.12;
        lfoDepth.gain.value = 0.35;
        lfo.connect(lfoDepth);
        lfoDepth.connect(waveGain.gain);
        lfo.start();

        src.connect(filter);
        filter.connect(waveGain);
        waveGain.connect(master);
        src.start();

        this.activeSources.push(src);
        this.activeOscillators.push(lfo);
        this.activeNodes.push(filter, waveGain, lfoDepth);
        return true;
      } else {
        // forest wind
        filter.type = 'bandpass';
        filter.frequency.value = 520;
        filter.Q.value = 1.4;

        const lfo = ctx.createOscillator();
        const lfoDepth = ctx.createGain();
        lfo.frequency.value = 0.18;
        lfoDepth.gain.value = 210;
        lfo.connect(lfoDepth);
        lfoDepth.connect(filter.frequency);
        lfo.start();
        this.activeOscillators.push(lfo);
        this.activeNodes.push(lfoDepth);
      }

      src.connect(filter);
      filter.connect(master);
      src.start();
      this.activeSources.push(src);
      this.activeNodes.push(filter);
      return true;
    }

    if (sound === 'bowl') {
      // Warm meditative harmonic chord (174 Hz + 261 Hz + 348 Hz)
      const freqs = [174, 261.63, 348];
      const gains = [0.22, 0.12, 0.08];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        g.gain.value = gains[idx];
        osc.connect(g);
        g.connect(master);
        osc.start();
        this.activeOscillators.push(osc);
        this.activeNodes.push(g);
      });
      return true;
    }

    return true;
  }

  stop(): void {
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      try {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.001, this.masterGain.gain.value), now);
        this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      } catch {
        // ignore ramp error
      }
      setTimeout(() => this.teardownImmediate(), 380);
    } else {
      this.teardownImmediate();
    }
  }
}

const engine = new WebAmbientAudioEngine();

export const isAmbientAudioSupported = true;

export function startAmbientSound(sound: AmbientSoundId, volume = 0.35): boolean {
  return engine.start(sound, volume);
}

export function stopAmbientSound(): void {
  engine.stop();
}
