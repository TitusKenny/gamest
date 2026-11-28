export type BgmMood = 'story' | 'highway' | 'boss';

interface ThemePattern {
  stepMs: number;
  bass: number[]; // MIDI note numbers (0 = rest)
  lead: number[]; // MIDI note numbers (0 = rest)
  pad: number[]; // Chord root MIDI notes every 4 steps
}

// Procedural retro synthwave / chiptune loops in D minor (zero external audio files!)
const THEMES: Record<BgmMood, ThemePattern> = {
  // Haunting slow post-apocalyptic synthwave (~80 BPM)
  story: {
    stepMs: 360,
    bass: [38, 0, 38, 0, 34, 0, 34, 0, 36, 0, 36, 0, 33, 0, 36, 0],
    lead: [62, 0, 65, 69, 0, 67, 65, 0, 64, 0, 67, 65, 62, 0, 57, 0],
    pad: [50, 46, 48, 45],
  },
  // Driving highway survival pulse (~118 BPM)
  highway: {
    stepMs: 255,
    bass: [38, 38, 45, 38, 34, 34, 41, 34, 36, 36, 43, 36, 33, 33, 40, 36],
    lead: [62, 0, 65, 0, 69, 67, 65, 62, 60, 0, 64, 0, 67, 65, 64, 60],
    pad: [50, 46, 48, 45],
  },
  // High-tension Boss / Extreme Disaster action riff (~145 BPM)
  boss: {
    stepMs: 205,
    bass: [38, 38, 38, 41, 38, 38, 43, 41, 34, 34, 34, 38, 33, 33, 36, 37],
    lead: [74, 73, 74, 0, 77, 76, 74, 72, 70, 0, 72, 74, 69, 0, 73, 0],
    pad: [50, 50, 46, 45],
  },
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class RetroBgm {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private stepIndex = 0;
  private mood: BgmMood = 'story';
  private playing = false;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.065;
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public start(mood: BgmMood = this.mood): void {
    this.mood = mood;
    if (this.muted) {
      this.playing = true;
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.playing && this.timerId !== null) return;
    this.playing = true;
    this.scheduleLoop();
  }

  public stop(): void {
    this.playing = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public setMood(nextMood: BgmMood): void {
    if (this.mood === nextMood) return;
    this.mood = nextMood;
    if (this.playing && !this.muted) {
      this.scheduleLoop();
    }
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.065, this.ctx.currentTime, 0.04);
    }
    if (mute) {
      if (this.timerId !== null) {
        window.clearInterval(this.timerId);
        this.timerId = null;
      }
    } else if (this.playing) {
      this.ensureContext();
      this.scheduleLoop();
    }
  }

  private scheduleLoop(): void {
    if (typeof window === 'undefined') return;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    const pattern = THEMES[this.mood];
    this.playStep();
    this.timerId = window.setInterval(() => this.playStep(), pattern.stepMs);
  }

  private playNote(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    filterHz?: number,
  ): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    if (filterHz) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterHz, now);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  private playPercussion(isKick: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    if (isKick) {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);
      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920, now);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    }
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  private playStep(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const pattern = THEMES[this.mood];
    const idx = this.stepIndex % 16;
    const durSec = (pattern.stepMs / 1000) * 0.92;

    // 1. Bassline
    const bassNote = pattern.bass[idx];
    if (bassNote > 0) {
      this.playNote(midiToFreq(bassNote), durSec * 0.9, 'sawtooth', 0.36, 420);
    }

    // 2. Lead melody
    const leadNote = pattern.lead[idx];
    if (leadNote > 0) {
      this.playNote(
        midiToFreq(leadNote),
        durSec * 1.1,
        this.mood === 'story' ? 'triangle' : 'square',
        this.mood === 'story' ? 0.28 : 0.2,
        this.mood === 'boss' ? 1800 : 1200,
      );
    }

    // 3. Atmospheric pad chord every 4 steps
    if (idx % 4 === 0) {
      const root = pattern.pad[Math.floor(idx / 4) % pattern.pad.length];
      const padDur = (pattern.stepMs / 1000) * 3.8;
      this.playNote(midiToFreq(root), padDur, 'sine', 0.18, 700);
      this.playNote(midiToFreq(root + 7), padDur, 'sine', 0.12, 700);
    }

    // 4. Subtle highway / boss percussion pulse
    if (this.mood !== 'story') {
      if (idx % 4 === 0) this.playPercussion(true);
      else if (idx % 2 === 1) this.playPercussion(false);
    }

    this.stepIndex = (this.stepIndex + 1) % 64;
  }
}
