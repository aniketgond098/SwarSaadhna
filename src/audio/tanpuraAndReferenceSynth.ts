import { swarTokenToFrequency } from '../music/hindustaniTheory';

/**
 * Web Audio API Acoustic Tanpura Drone & Reference Swar Synthesizer.
 * Generates continuous 4-string tanpura accompaniment (Pa - Sa' - Sa' - Sa.)
 * and clean reference swar/phrase playback without external audio dependencies.
 */
class HindustaniAudioSynth {
  private ctx: AudioContext | null = null;
  private tanpuraGain: GainNode | null = null;
  private tanpuraTimer: number | null = null;
  private tanpuraActive = false;
  private currentSaHz = 130.81;
  private tanpuraVolume = 0.28;
  private tanpuraFirstString: 'P' | 'm' = 'P';
  private phraseTimers: number[] = [];

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getContext(): AudioContext {
    return this.ensureContext();
  }

  public setSaHz(saHz: number): void {
    this.currentSaHz = saHz;
  }

  public setTanpuraVolume(vol: number): void {
    this.tanpuraVolume = Math.max(0, Math.min(1, vol));
    if (this.tanpuraGain && this.ctx) {
      this.tanpuraGain.gain.setTargetAtTime(this.tanpuraVolume, this.ctx.currentTime, 0.08);
    }
  }

  public setTanpuraStringMode(mode: 'P' | 'm'): void {
    this.tanpuraFirstString = mode;
  }

  public isTanpuraPlaying(): boolean {
    return this.tanpuraActive;
  }

  private pluckTanpuraString(freqHz: number, startTime: number, duration: number, weight: number): void {
    if (!this.ctx || !this.tanpuraGain) return;
    const ctx = this.ctx;

    // Jawari-inspired harmonic blend: fundamental + warm upper partials
    const partials = [
      { mult: 1, gain: 0.42 },
      { mult: 2, gain: 0.34 },
      { mult: 3, gain: 0.16 },
      { mult: 4, gain: 0.11 },
      { mult: 5, gain: 0.07 },
      { mult: 6, gain: 0.04 },
    ];

    const stringBus = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2400, freqHz * 7.5), startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freqHz * 2.8), startTime + duration);
    filter.Q.value = 1.4;

    stringBus.gain.setValueAtTime(0.0001, startTime);
    stringBus.gain.linearRampToValueAtTime(0.24 * weight, startTime + 0.09);
    stringBus.gain.exponentialRampToValueAtTime(0.0005, startTime + duration);

    stringBus.connect(filter);
    filter.connect(this.tanpuraGain);

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const pGain = ctx.createGain();
      osc.type = p.mult <= 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freqHz * p.mult, startTime);
      // Subtle jawari detune shimmer on upper partials
      if (p.mult >= 3) {
        osc.detune.setValueAtTime((p.mult % 2 === 0 ? 1 : -1) * 2.5, startTime);
      }
      pGain.gain.value = p.gain;
      osc.connect(pGain);
      pGain.connect(stringBus);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.05);
    });
  }

  private scheduleTanpuraCycle(): void {
    if (!this.tanpuraActive || !this.ctx) return;
    const now = this.ctx.currentTime + 0.05;

    // Classic 4-string cycle: [Pa or ma] -> Sa(Madhya) -> Sa(Madhya) -> Sa(Mandra)
    const firstFreq =
      this.tanpuraFirstString === 'P' ? this.currentSaHz * (3 / 2) : this.currentSaHz * (4 / 3);
    const madhyaSa = this.currentSaHz * 2; // Played an octave above Kharaj Sa if Sa < 160, else Madhya/Mandra balance
    const baseSa = this.currentSaHz;
    const upperSa = baseSa < 160 ? baseSa * 2 : baseSa;
    const lowerSa = baseSa < 160 ? baseSa : baseSa * 0.5;
    const firstStringFreq = baseSa < 160 ? firstFreq : firstFreq * 0.5;

    // Gentle 4.4s cycle with overlapping decay for seamless continuous drone
    void madhyaSa;
    this.pluckTanpuraString(firstStringFreq, now, 3.6, 0.85);
    this.pluckTanpuraString(upperSa, now + 0.95, 3.8, 0.95);
    this.pluckTanpuraString(upperSa, now + 1.85, 3.8, 0.92);
    this.pluckTanpuraString(lowerSa, now + 2.85, 4.3, 1.0);
  }

  public startTanpura(saHz: number): void {
    this.currentSaHz = saHz;
    const ctx = this.ensureContext();
    if (!this.tanpuraGain) {
      this.tanpuraGain = ctx.createGain();
      this.tanpuraGain.gain.value = this.tanpuraVolume;
      this.tanpuraGain.connect(ctx.destination);
    }
    if (this.tanpuraActive) return;

    this.tanpuraActive = true;
    this.tanpuraGain.gain.setTargetAtTime(this.tanpuraVolume, ctx.currentTime, 0.1);
    this.scheduleTanpuraCycle();
    this.tanpuraTimer = window.setInterval(() => {
      this.scheduleTanpuraCycle();
    }, 3900);
  }

  public stopTanpura(): void {
    this.tanpuraActive = false;
    if (this.tanpuraTimer !== null) {
      clearInterval(this.tanpuraTimer);
      this.tanpuraTimer = null;
    }
    if (this.tanpuraGain && this.ctx) {
      this.tanpuraGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
    }
  }

  public toggleTanpura(saHz: number): boolean {
    if (this.tanpuraActive) {
      this.stopTanpura();
      return false;
    } else {
      this.startTanpura(saHz);
      return true;
    }
  }

  public playReferenceSwar(swarToken: string, saHz: number, durationSec = 1.6): void {
    const ctx = this.ensureContext();
    const freqHz = swarTokenToFrequency(swarToken, saHz);
    const now = ctx.currentTime + 0.02;

    const bus = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = Math.min(3200, freqHz * 6);

    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(0.24, now + 0.1);
    bus.gain.setValueAtTime(0.22, now + Math.max(0.2, durationSec - 0.18));
    bus.gain.exponentialRampToValueAtTime(0.0005, now + durationSec);

    bus.connect(filter);
    filter.connect(ctx.destination);

    // Warm bansuri / harmonium-reed reference tone
    const partials = [
      { type: 'sine' as OscillatorType, mult: 1, gain: 0.72 },
      { type: 'triangle' as OscillatorType, mult: 2, gain: 0.2 },
      { type: 'sine' as OscillatorType, mult: 3, gain: 0.08 },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const pGain = ctx.createGain();
      osc.type = p.type;
      osc.frequency.setValueAtTime(freqHz * p.mult, now);
      pGain.gain.value = p.gain;
      osc.connect(pGain);
      pGain.connect(bus);
      osc.start(now);
      osc.stop(now + durationSec + 0.05);
    });
  }

  public stopReferencePhrase(): void {
    this.phraseTimers.forEach((id) => clearTimeout(id));
    this.phraseTimers = [];
  }

  public playReferencePhrase(
    swarTokens: string[],
    saHz: number,
    noteDurationMs = 750,
    onStep?: (index: number | null) => void
  ): void {
    this.stopReferencePhrase();
    if (swarTokens.length === 0) return;

    swarTokens.forEach((token, idx) => {
      const startDelay = idx * noteDurationMs;
      const timerId = window.setTimeout(() => {
        onStep?.(idx);
        this.playReferenceSwar(token, saHz, Math.max(0.4, (noteDurationMs * 0.88) / 1000));
      }, startDelay);
      this.phraseTimers.push(timerId);
    });

    const endTimer = window.setTimeout(() => {
      onStep?.(null);
    }, swarTokens.length * noteDurationMs + 100);
    this.phraseTimers.push(endTimer);
  }

  /**
   * Plays a smooth connected glide (Meend) from one swar token to another
   * so learners can hear the unbroken microtonal transition.
   */
  public playGlidePhrase(
    tokens: string[],
    saHz: number,
    segmentDurationSec = 1.15
  ): void {
    if (tokens.length < 2) {
      if (tokens[0]) this.playReferenceSwar(tokens[0], saHz, segmentDurationSec);
      return;
    }
    const ctx = this.ensureContext();
    const now = ctx.currentTime + 0.03;
    const totalSec = segmentDurationSec * (tokens.length - 1);

    const bus = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = Math.min(2800, saHz * 10);

    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(0.22, now + 0.12);
    bus.gain.setValueAtTime(0.2, now + Math.max(0.25, totalSec - 0.16));
    bus.gain.exponentialRampToValueAtTime(0.0005, now + totalSec);

    bus.connect(filter);
    filter.connect(ctx.destination);

    const partials = [
      { type: 'sine' as OscillatorType, mult: 1, gain: 0.74 },
      { type: 'triangle' as OscillatorType, mult: 2, gain: 0.18 },
      { type: 'sine' as OscillatorType, mult: 3, gain: 0.08 },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const pGain = ctx.createGain();
      osc.type = p.type;
      const startFreq = swarTokenToFrequency(tokens[0], saHz) * p.mult;
      osc.frequency.setValueAtTime(startFreq, now);
      for (let i = 1; i < tokens.length; i++) {
        const targetFreq = swarTokenToFrequency(tokens[i], saHz) * p.mult;
        const holdEnd = now + (i - 1) * segmentDurationSec + 0.18;
        const arriveAt = now + i * segmentDurationSec;
        osc.frequency.setValueAtTime(
          swarTokenToFrequency(tokens[i - 1], saHz) * p.mult,
          holdEnd
        );
        osc.frequency.exponentialRampToValueAtTime(targetFreq, arriveAt);
      }
      pGain.gain.value = p.gain;
      osc.connect(pGain);
      pGain.connect(bus);
      osc.start(now);
      osc.stop(now + totalSec + 0.06);
    });
  }

  /**
   * Synthesizes a clean percussive beat marker for Dadra, Keharwa, and Teentaal practice
   * without requiring external drum audio samples.
   */
  public playTaalBeat(role: 'sam' | 'tali' | 'khali' | 'beat'): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + 0.01;

    const osc = ctx.createOscillator();
    const clickOsc = ctx.createOscillator();
    const gain = ctx.createGain();
    const clickGain = ctx.createGain();

    if (role === 'sam') {
      // Resonant Sam stroke: warm bass body + distinct gold chime accent
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(78, now + 0.16);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.42, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      clickOsc.type = 'triangle';
      clickOsc.frequency.setValueAtTime(660, now);
      clickGain.gain.setValueAtTime(0.18, now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    } else if (role === 'tali') {
      // Crisp clap / tali pulse
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(115, now + 0.11);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      clickOsc.type = 'sine';
      clickOsc.frequency.setValueAtTime(520, now);
      clickGain.gain.setValueAtTime(0.11, now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    } else if (role === 'khali') {
      // Light open wave stroke (Khali) without heavy bass
      osc.type = 'sine';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.07);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      clickOsc.type = 'sine';
      clickOsc.frequency.setValueAtTime(840, now);
      clickGain.gain.setValueAtTime(0.06, now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    } else {
      // Gentle standard matra pulse
      osc.type = 'sine';
      osc.frequency.setValueAtTime(310, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.06);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      clickOsc.type = 'sine';
      clickOsc.frequency.setValueAtTime(420, now);
      clickGain.gain.setValueAtTime(0.03, now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    clickOsc.connect(clickGain);
    clickGain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.25);
    clickOsc.start(now);
    clickOsc.stop(now + 0.09);
  }
}

export const audioSynth = new HindustaniAudioSynth();
