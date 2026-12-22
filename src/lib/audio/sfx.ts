// Pure Web Audio API Ultraman-inspired light-hero sound effects & starry piano synthesizer
// Hardened for iOS Safari / Android Chrome: plays 1-sample silent buffer on gesture unlock
// and awaits AudioContext.resume() before scheduling oscillators.

class SoundEffectEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  unlock(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    // Play a 1-sample silent buffer synchronously inside the user gesture (WebKit/iOS unlock)
    try {
      const buffer = this.ctx.createBuffer(1, 1, 22050);
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(this.ctx.destination);
      source.start(0);
    } catch {
      // Ignore if context is already running or restricted
    }

    return this.ctx;
  }

  private withActiveContext(fn: (ctx: AudioContext) => void) {
    if (this.muted) return;
    const ctx = this.unlock();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          if (!this.muted) fn(ctx);
        })
        .catch(() => {});
      return;
    }
    fn(ctx);
  }

  /** Hero laser beam sound when answering right */
  playBeamShot() {
    this.withActiveContext((ctx) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.28);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(590, now);
      osc2.frequency.exponentialRampToValueAtTime(1480, now + 0.22);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      gain2.gain.setValueAtTime(0.001, now);
      gain2.gain.linearRampToValueAtTime(0.16, now + 0.02);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(gain).connect(ctx.destination);
      osc2.connect(gain2).connect(ctx.destination);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.36);
      osc2.stop(now + 0.3);
    });
  }

  /** Crisp crystal collect ding */
  playStarCollect() {
    this.withActiveContext((ctx) => {
      const now = ctx.currentTime;
      const notes = [659.25, 880, 1174.66];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.065;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.2, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.24);
      });
    });
  }

  /** Playful boing when a silly monster hops away */
  playMonsterEscape() {
    this.withActiveContext((ctx) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.16);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.28);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.34);
    });
  }

  /** Classic Ultraman Color Timer "di-dong" eye-care chime */
  playTimerBlink() {
    this.withActiveContext((ctx) => {
      const now = ctx.currentTime;
      [0, 0.32].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(987.77, now + offset);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(0.2, now + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.22);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.24);
      });
    });
  }

  /** Triumphant chapter clear fanfare */
  playVictoryFanfare() {
    this.withActiveContext((ctx) => {
      const now = ctx.currentTime;
      const melody = [
        { freq: 523.25, t: 0, dur: 0.14 },
        { freq: 659.25, t: 0.12, dur: 0.14 },
        { freq: 783.99, t: 0.24, dur: 0.14 },
        { freq: 1046.5, t: 0.38, dur: 0.45 },
      ];
      for (const note of melody) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note.freq, now + note.t);
        gain.gain.setValueAtTime(0.001, now + note.t);
        gain.gain.linearRampToValueAtTime(0.22, now + note.t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + note.t + note.dur);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + note.t);
        osc.stop(now + note.t + note.dur + 0.03);
      }
    });
  }

  /** Soft UI tap feedback */
  playTap() {
    this.withActiveContext((ctx) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.06);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    });
  }

  /** Starry piano note (C4 .. C5) */
  playPianoNote(freq: number) {
    this.withActiveContext((ctx) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(freq * 2, now);

      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(0.08, now);
      hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

      osc.connect(gain);
      harmonic.connect(hGain).connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      harmonic.start(now);
      osc.stop(now + 0.68);
      harmonic.stop(now + 0.4);
    });
  }
}

export const sfx = new SoundEffectEngine();
