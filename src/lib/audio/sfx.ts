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

  /** Full cinematic Ultraman / Kaiju signature move sound: charge-up shimmer -> vibrato beam -> impact star chime */
  playSignatureMoveFx(style: 'beam' | 'electric' | 'flame' | 'sonic' | 'cheer' = 'beam') {
    this.withActiveContext((ctx) => {
      const now = ctx.currentTime;

      if (style === 'cheer') {
        // Joyful ascending arpeggio for friendly kaiju (Pigmon / Kanegon)
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          const t = now + i * 0.08;
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.linearRampToValueAtTime(0.22, t + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
          osc.connect(gain).connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.34);
        });
        return;
      }

      // Phase 1 (0.00s -> 0.40s): Iconic rising energy charge-up shimmer
      const chargeOsc = ctx.createOscillator();
      const chargeGain = ctx.createGain();
      chargeOsc.type = 'sine';
      chargeOsc.frequency.setValueAtTime(280, now);
      chargeOsc.frequency.exponentialRampToValueAtTime(1420, now + 0.38);
      chargeGain.gain.setValueAtTime(0.001, now);
      chargeGain.gain.linearRampToValueAtTime(0.16, now + 0.28);
      chargeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      chargeOsc.connect(chargeGain).connect(ctx.destination);
      chargeOsc.start(now);
      chargeOsc.stop(now + 0.44);

      // Phase 2 (0.36s -> 1.48s): Classic Tokusatsu vibrato energy beam / thunder / sonic wave
      const beamStart = now + 0.36;
      const beamDur = 1.12;
      const carrier = ctx.createOscillator();
      const subOsc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const beamGain = ctx.createGain();

      carrier.type = style === 'sonic' ? 'triangle' : 'sawtooth';
      subOsc.type = 'sine';

      const baseFreq =
        style === 'electric' ? 760 : style === 'flame' ? 240 : style === 'sonic' ? 360 : 540;
      carrier.frequency.setValueAtTime(baseFreq * 1.35, beamStart);
      carrier.frequency.exponentialRampToValueAtTime(baseFreq, beamStart + 0.22);
      carrier.frequency.linearRampToValueAtTime(baseFreq * 0.88, beamStart + beamDur);

      subOsc.frequency.setValueAtTime(baseFreq * 0.5, beamStart);
      subOsc.frequency.exponentialRampToValueAtTime(baseFreq * 0.35, beamStart + beamDur);

      // Classic Showa/Heisei Ultraman beam warble (LFO vibrato ~18-26Hz)
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(style === 'electric' ? 32 : style === 'sonic' ? 14 : 22, beamStart);
      lfoGain.gain.setValueAtTime(style === 'electric' ? 180 : 65, beamStart);
      lfo.connect(lfoGain).connect(carrier.frequency);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(style === 'flame' ? 950 : 1850, beamStart);
      filter.Q.setValueAtTime(1.4, beamStart);

      beamGain.gain.setValueAtTime(0.001, beamStart);
      beamGain.gain.linearRampToValueAtTime(0.14, beamStart + 0.06);
      beamGain.gain.setValueAtTime(0.11, beamStart + beamDur - 0.35);
      beamGain.gain.exponentialRampToValueAtTime(0.001, beamStart + beamDur);

      carrier.connect(filter);
      subOsc.connect(filter);
      filter.connect(beamGain).connect(ctx.destination);

      carrier.start(beamStart);
      subOsc.start(beamStart);
      lfo.start(beamStart);
      carrier.stop(beamStart + beamDur + 0.05);
      subOsc.stop(beamStart + beamDur + 0.05);
      lfo.stop(beamStart + beamDur + 0.05);

      // Filtered noise whoosh layer for cinematic power
      const noiseLen = Math.floor(ctx.sampleRate * 0.9);
      const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < noiseLen; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'highpass';
      noiseFilter.frequency.setValueAtTime(1400, beamStart);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.001, beamStart);
      noiseGain.gain.linearRampToValueAtTime(0.08, beamStart + 0.08);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, beamStart + 0.88);
      noiseSrc.connect(noiseFilter).connect(noiseGain).connect(ctx.destination);
      noiseSrc.start(beamStart);

      // Phase 3 (1.15s): Sparkling cosmic burst chime
      const chimeStart = now + 1.12;
      [880, 1318.5, 1760].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        const t = chimeStart + idx * 0.055;
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.14, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(g).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    });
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
