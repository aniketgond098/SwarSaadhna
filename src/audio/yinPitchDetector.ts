/**
 * Real-time YIN Fundamental Frequency Estimator (de Cheveigné & Kawahara, 2002).
 * Pure Web Audio time-domain processing with noise-floor gating and parabolic interpolation.
 */

export interface YinDetectionResult {
  frequencyHz: number | null;
  confidence: number; // 0..1 (1 = perfectly periodic)
  rms: number;        // Signal loudness
  isVoiced: boolean;
}

const DEFAULT_MIN_FREQ = 68;
const DEFAULT_MAX_FREQ = 920;
const DEFAULT_THRESHOLD = 0.16;
const DEFAULT_RMS_GATE = 0.012;

export function detectPitchYIN(
  buffer: Float32Array,
  sampleRate: number,
  options?: {
    minFreq?: number;
    maxFreq?: number;
    threshold?: number;
    rmsGate?: number;
  }
): YinDetectionResult {
  const minFreq = options?.minFreq ?? DEFAULT_MIN_FREQ;
  const maxFreq = options?.maxFreq ?? DEFAULT_MAX_FREQ;
  const threshold = options?.threshold ?? DEFAULT_THRESHOLD;
  const rmsGate = options?.rmsGate ?? DEFAULT_RMS_GATE;

  // 1. Compute RMS energy to gate silence & room noise
  let sumSquares = 0;
  for (let i = 0; i < buffer.length; i++) {
    const v = buffer[i];
    sumSquares += v * v;
  }
  const rms = Math.sqrt(sumSquares / buffer.length);
  if (rms < rmsGate) {
    return { frequencyHz: null, confidence: 0, rms, isVoiced: false };
  }

  const halfBuffer = Math.floor(buffer.length / 2);
  const minTau = Math.max(2, Math.floor(sampleRate / maxFreq));
  const maxTau = Math.min(halfBuffer - 1, Math.floor(sampleRate / minFreq));

  if (maxTau <= minTau) {
    return { frequencyHz: null, confidence: 0, rms, isVoiced: false };
  }

  // 2. Squared difference function d(tau)
  const diff = new Float32Array(maxTau + 1);
  for (let tau = 1; tau <= maxTau; tau++) {
    let sum = 0;
    for (let j = 0; j < halfBuffer; j++) {
      const delta = buffer[j] - buffer[j + tau];
      sum += delta * delta;
    }
    diff[tau] = sum;
  }

  // 3. Cumulative mean normalized difference function d'(tau)
  const cmndf = new Float32Array(maxTau + 1);
  cmndf[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau <= maxTau; tau++) {
    runningSum += diff[tau];
    cmndf[tau] = runningSum > 0 ? (diff[tau] * tau) / runningSum : 1;
  }

  // 4. Absolute threshold search starting from minTau
  let tauEstimate = -1;
  for (let tau = minTau; tau <= maxTau; tau++) {
    if (cmndf[tau] < threshold) {
      while (tau + 1 <= maxTau && cmndf[tau + 1] < cmndf[tau]) {
        tau++;
      }
      tauEstimate = tau;
      break;
    }
  }

  // Fallback global minimum inside range if threshold wasn't crossed
  if (tauEstimate === -1) {
    let minVal = Infinity;
    let bestTau = -1;
    for (let tau = minTau; tau <= maxTau; tau++) {
      if (cmndf[tau] < minVal) {
        minVal = cmndf[tau];
        bestTau = tau;
      }
    }
    if (bestTau === -1 || minVal > 0.28) {
      return {
        frequencyHz: null,
        confidence: Math.max(0, 1 - (minVal === Infinity ? 1 : minVal)),
        rms,
        isVoiced: false,
      };
    }
    tauEstimate = bestTau;
  }

  // 5. Parabolic interpolation around tauEstimate for sub-sample precision
  let betterTau = tauEstimate;
  if (tauEstimate > 1 && tauEstimate < maxTau) {
    const s0 = cmndf[tauEstimate - 1];
    const s1 = cmndf[tauEstimate];
    const s2 = cmndf[tauEstimate + 1];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (Math.abs(denom) > 1e-6) {
      betterTau = tauEstimate + (s2 - s0) / denom;
    }
  }

  const frequencyHz = sampleRate / betterTau;
  const confidence = Math.max(0, Math.min(1, 1 - cmndf[tauEstimate]));

  if (!Number.isFinite(frequencyHz) || frequencyHz < minFreq || frequencyHz > maxFreq || confidence < 0.7) {
    return { frequencyHz: null, confidence, rms, isVoiced: false };
  }

  return {
    frequencyHz,
    confidence,
    rms,
    isVoiced: true,
  };
}
