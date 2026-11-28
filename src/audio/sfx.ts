export class RetroSfx {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private beep(freq: number, duration: number, type: OscillatorType = 'square', gainVal = 0.08): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  playShot(): void {
    this.beep(520, 0.06, 'square', 0.05);
  }

  playCollision(): void {
    this.beep(110, 0.14, 'sawtooth', 0.1);
  }

  playChest(): void {
    this.beep(523, 0.08, 'square', 0.07);
    setTimeout(() => this.beep(659, 0.08, 'square', 0.07), 70);
    setTimeout(() => this.beep(784, 0.12, 'square', 0.08), 140);
  }

  playUpgrade(): void {
    this.beep(440, 0.08, 'triangle', 0.09);
    setTimeout(() => this.beep(660, 0.1, 'triangle', 0.09), 80);
    setTimeout(() => this.beep(880, 0.16, 'square', 0.08), 170);
  }

  playAlert(): void {
    this.beep(320, 0.14, 'sawtooth', 0.09);
    setTimeout(() => this.beep(240, 0.18, 'sawtooth', 0.09), 150);
  }
}
