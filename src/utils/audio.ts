class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(val: boolean): void {
    this.enabled = val;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playTap(): void {
    this.playTone(320, 0.045, 'triangle', 0.035);
  }

  public playPlace(): void {
    this.playTone(460, 0.11, 'sine', 0.065);
    this.playTone(690, 0.09, 'triangle', 0.03, 0.015);
  }

  public playNote(): void {
    this.playTone(580, 0.04, 'sine', 0.025);
  }

  public playErase(): void {
    this.playTone(230, 0.07, 'triangle', 0.035);
  }

  public playError(): void {
    this.playTone(170, 0.14, 'triangle', 0.09);
    this.playTone(135, 0.18, 'sine', 0.07, 0.05);
  }

  public playBridgeSeal(): void {
    this.playTone(523.25, 0.24, 'sine', 0.065);
    this.playTone(783.99, 0.28, 'triangle', 0.055, 0.06);
  }

  public playUnitComplete(): void {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.28, 'sine', 0.06, idx * 0.055);
    });
  }

  public playVictory(): void {
    const chord = [392, 493.88, 587.33, 783.99, 987.77];
    chord.forEach((n, idx) => {
      this.playTone(n, 0.45, 'sine', 0.07, idx * 0.085);
    });
  }
}

export const soundEngine = new SoundEngine();
