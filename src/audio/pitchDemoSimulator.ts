import { PitchSample } from './useMicrophonePitch';
import {
  centsBetweenFrequencies,
  frequencyToSwar,
  swarTokenToFrequency,
} from '../music/hindustaniTheory';

/**
 * Generates deterministic-feeling simulated pitch frames for UI preview (Demo Mode)
 * when testing without a physical microphone. Never used as real vocal performance data.
 */
export function createDemoPitchSample(params: {
  targetSequence: string[];
  saHz: number;
  elapsedMs: number;
  noteDurationMs: number;
}): { sample: PitchSample; activeNoteIndex: number; stabilityScore: number } {
  const { targetSequence, saHz, elapsedMs, noteDurationMs } = params;
  const safeSeq = targetSequence.length > 0 ? targetSequence : ['S'];
  const stepMs = Math.max(900, noteDurationMs);
  const rawIdx = Math.floor(elapsedMs / stepMs) % safeSeq.length;
  const token = safeSeq[rawIdx];
  const baseHz = swarTokenToFrequency(token, saHz);

  // Brief realistic breath pause (140ms) between transitions in multi-note sequences
  const withinNoteMs = elapsedMs % stepMs;
  if (safeSeq.length > 1 && withinNoteMs > stepMs - 140) {
    return {
      sample: {
        timestamp: Date.now(),
        frequencyHz: null,
        confidence: 0,
        rms: 0.005,
        centsFromSa: null,
        swarInfo: null,
      },
      activeNoteIndex: rawIdx,
      stabilityScore: 84,
    };
  }

  // Natural vocal micro-vibrato + gentle intonation drift (±14 cents max)
  const tSec = elapsedMs / 1000;
  const vibratoCents = Math.sin(tSec * 2 * Math.PI * 5.2) * 5.5;
  const driftCents = Math.sin(tSec * 0.9) * 8.5;
  const totalOffsetCents = vibratoCents + driftCents;

  const simHz = baseHz * Math.pow(2, totalOffsetCents / 1200);
  const swarInfo = frequencyToSwar(simHz, saHz);
  const centsFromSa = centsBetweenFrequencies(simHz, saHz);

  return {
    sample: {
      timestamp: Date.now(),
      frequencyHz: simHz,
      confidence: 0.94,
      rms: 0.065,
      centsFromSa,
      swarInfo,
    },
    activeNoteIndex: rawIdx,
    stabilityScore: 86,
  };
}
