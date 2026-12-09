export interface SwarDefinition {
  id: string;        // e.g. 'S', 'r', 'R', 'g', 'G', 'm', 'M', 'P', 'd', 'D', 'n', 'N'
  shortName: string; // e.g. 'Sa', 're', 'Re', 'ga', 'Ga', 'ma', 'Ma', 'Pa', 'dha', 'Dha', 'ni', 'Ni'
  fullName: string;  // e.g. 'Shadja'
  devanagari: string;
  semitones: number; // 0..11
  ratio: number;     // Hindustani Just Intonation ratio relative to Sa
  isShuddha: boolean;
}

export const SWAR_MAP: SwarDefinition[] = [
  { id: 'S', shortName: 'Sa', fullName: 'Shadja', devanagari: 'सा', semitones: 0, ratio: 1 / 1, isShuddha: true },
  { id: 'r', shortName: 're', fullName: 'Komal Rishabh', devanagari: 'रे॒', semitones: 1, ratio: 16 / 15, isShuddha: false },
  { id: 'R', shortName: 'Re', fullName: 'Shuddha Rishabh', devanagari: 'रे', semitones: 2, ratio: 9 / 8, isShuddha: true },
  { id: 'g', shortName: 'ga', fullName: 'Komal Gandhar', devanagari: 'ग॒', semitones: 3, ratio: 6 / 5, isShuddha: false },
  { id: 'G', shortName: 'Ga', fullName: 'Shuddha Gandhar', devanagari: 'ग', semitones: 4, ratio: 5 / 4, isShuddha: true },
  { id: 'm', shortName: 'ma', fullName: 'Shuddha Madhyam', devanagari: 'म', semitones: 5, ratio: 4 / 3, isShuddha: true },
  { id: 'M', shortName: 'Ma', fullName: 'Tivra Madhyam', devanagari: 'म॑', semitones: 6, ratio: 45 / 32, isShuddha: false },
  { id: 'P', shortName: 'Pa', fullName: 'Pancham', devanagari: 'प', semitones: 7, ratio: 3 / 2, isShuddha: true },
  { id: 'd', shortName: 'dha', fullName: 'Komal Dhaivat', devanagari: 'ध॒', semitones: 8, ratio: 8 / 5, isShuddha: false },
  { id: 'D', shortName: 'Dha', fullName: 'Shuddha Dhaivat', devanagari: 'ध', semitones: 9, ratio: 5 / 3, isShuddha: true },
  { id: 'n', shortName: 'ni', fullName: 'Komal Nishad', devanagari: 'नि॒', semitones: 10, ratio: 9 / 5, isShuddha: false },
  { id: 'N', shortName: 'Ni', fullName: 'Shuddha Nishad', devanagari: 'नि', semitones: 11, ratio: 15 / 8, isShuddha: true },
];

export type OctaveRegister = 'Mandra' | 'Madhya' | 'Taar';

export interface SwarToken {
  swarId: string;
  octaveOffset: -1 | 0 | 1; // -1 = Mandra (.S), 0 = Madhya (S), +1 = Taar (S')
  label: string;
}

export interface DetectedSwarInfo {
  frequencyHz: number;
  swar: SwarDefinition;
  octaveOffset: number; // -1 Mandra, 0 Madhya, 1 Taar
  octaveLabel: OctaveRegister | 'Ati-Mandra' | 'Ati-Taar';
  displayNotation: string;
  centsOffset: number; // -50 to +50 relative to Just Intonation swar
  tuningState: 'in_tune' | 'sharp' | 'flat';
  westernNote: string;
}

const WESTERN_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export interface SaPreset {
  note: string;
  frequencyHz: number;
  sargamScaleLabel: string;
}

export const SA_PRESETS: SaPreset[] = [
  { note: 'G#2', frequencyHz: 103.83, sargamScaleLabel: 'Kali 4 (Lower)' },
  { note: 'A2', frequencyHz: 110.0, sargamScaleLabel: 'Safed 6 (Lower)' },
  { note: 'A#2', frequencyHz: 116.54, sargamScaleLabel: 'Kali 5 (Lower)' },
  { note: 'B2', frequencyHz: 123.47, sargamScaleLabel: 'Safed 7 (Lower)' },
  { note: 'C3', frequencyHz: 130.81, sargamScaleLabel: 'Safed 1 (Male Std)' },
  { note: 'C#3', frequencyHz: 138.59, sargamScaleLabel: 'Kali 1 (Male Classic)' },
  { note: 'D3', frequencyHz: 146.83, sargamScaleLabel: 'Safed 2' },
  { note: 'D#3', frequencyHz: 155.56, sargamScaleLabel: 'Kali 2' },
  { note: 'E3', frequencyHz: 164.81, sargamScaleLabel: 'Safed 3' },
  { note: 'F3', frequencyHz: 174.61, sargamScaleLabel: 'Safed 4' },
  { note: 'F#3', frequencyHz: 185.0, sargamScaleLabel: 'Kali 3' },
  { note: 'G3', frequencyHz: 196.0, sargamScaleLabel: 'Safed 5' },
  { note: 'G#3', frequencyHz: 207.65, sargamScaleLabel: 'Kali 4 (Female Std)' },
  { note: 'A3', frequencyHz: 220.0, sargamScaleLabel: 'Safed 6 (Female Classic)' },
  { note: 'A#3', frequencyHz: 233.08, sargamScaleLabel: 'Kali 5' },
  { note: 'B3', frequencyHz: 246.94, sargamScaleLabel: 'Safed 7' },
  { note: 'C4', frequencyHz: 261.63, sargamScaleLabel: 'Safed 1 (Upper)' },
];

export function frequencyToWesternNote(freqHz: number): string {
  if (freqHz <= 0) return '--';
  const midi = Math.round(69 + 12 * Math.log2(freqHz / 440));
  const noteIdx = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return `${WESTERN_NOTES[noteIdx]}${octave}`;
}

export function parseSwarToken(token: string): SwarToken {
  const trimmed = token.trim();
  let octaveOffset: -1 | 0 | 1 = 0;
  let core = trimmed;
  if (core.startsWith('.')) {
    octaveOffset = -1;
    core = core.slice(1);
  } else if (core.endsWith("'")) {
    octaveOffset = 1;
    core = core.slice(0, -1);
  }
  const swar = SWAR_MAP.find((s) => s.id === core) || SWAR_MAP[0];
  const label =
    octaveOffset === -1 ? `.${swar.shortName}` : octaveOffset === 1 ? `${swar.shortName}'` : swar.shortName;
  return {
    swarId: swar.id,
    octaveOffset,
    label,
  };
}

export function swarTokenToFrequency(token: string, saHz: number): number {
  const parsed = parseSwarToken(token);
  const swar = SWAR_MAP.find((s) => s.id === parsed.swarId) || SWAR_MAP[0];
  return saHz * swar.ratio * Math.pow(2, parsed.octaveOffset);
}

export function formatSwarNotation(swar: SwarDefinition, octaveOffset: number): string {
  if (octaveOffset < 0) return `.${swar.shortName}`;
  if (octaveOffset > 0) return `${swar.shortName}'`;
  return swar.shortName;
}

export function frequencyToSwar(freqHz: number, saHz: number): DetectedSwarInfo {
  const centsFromSa = 1200 * Math.log2(freqHz / saHz);
  const octaveOffset = Math.floor(centsFromSa / 1200);
  const modCents = ((centsFromSa % 1200) + 1200) % 1200;

  let bestSwar = SWAR_MAP[0];
  let bestCentsDiff = Infinity;
  let adjustedOctave = octaveOffset;

  // Check all 12 swaras + upper Sa (wrap-around around 1200 cents)
  for (const swar of SWAR_MAP) {
    const targetCents = 1200 * Math.log2(swar.ratio);
    const diff = modCents - targetCents;
    if (Math.abs(diff) < Math.abs(bestCentsDiff)) {
      bestCentsDiff = diff;
      bestSwar = swar;
      adjustedOctave = octaveOffset;
    }
  }

  // Wrap-around check for Taar Sa just below 1200 cents
  const wrapDiff = modCents - 1200;
  if (Math.abs(wrapDiff) < Math.abs(bestCentsDiff)) {
    bestCentsDiff = wrapDiff;
    bestSwar = SWAR_MAP[0];
    adjustedOctave = octaveOffset + 1;
  }

  const tuningState: 'in_tune' | 'sharp' | 'flat' =
    Math.abs(bestCentsDiff) <= 18 ? 'in_tune' : bestCentsDiff > 0 ? 'sharp' : 'flat';

  let octaveLabel: DetectedSwarInfo['octaveLabel'] = 'Madhya';
  if (adjustedOctave === -1) octaveLabel = 'Mandra';
  else if (adjustedOctave < -1) octaveLabel = 'Ati-Mandra';
  else if (adjustedOctave === 1) octaveLabel = 'Taar';
  else if (adjustedOctave > 1) octaveLabel = 'Ati-Taar';

  return {
    frequencyHz: freqHz,
    swar: bestSwar,
    octaveOffset: adjustedOctave,
    octaveLabel,
    displayNotation: formatSwarNotation(bestSwar, adjustedOctave),
    centsOffset: Math.round(bestCentsDiff),
    tuningState,
    westernNote: frequencyToWesternNote(freqHz),
  };
}

export function centsBetweenFrequencies(measuredHz: number, targetHz: number): number {
  if (measuredHz <= 0 || targetHz <= 0) return 0;
  return 1200 * Math.log2(measuredHz / targetHz);
}

export interface VocalCalibrationResult {
  speechMedianHz: number;
  singingMinHz: number;
  singingMaxHz: number;
  recommendedSaHz: number;
  recommendedSaNote: string;
  vocalRegister: string;
  rationale: string;
}

/**
 * Estimates comfortable singing register and starting Sa from BOTH natural speech
 * baseline and actual sung/hummed notes. Speech alone never determines singing range;
 * the sung range carries primary weight while speech calibrates register context.
 */
export function recommendSaFromVocalAnalysis(
  speechSamplesHz: number[],
  singingSamplesHz: number[]
): VocalCalibrationResult {
  const cleanSpeech = speechSamplesHz.filter((f) => f >= 70 && f <= 450).sort((a, b) => a - b);
  const cleanSinging = singingSamplesHz.filter((f) => f >= 70 && f <= 750).sort((a, b) => a - b);

  const speechMedianHz =
    cleanSpeech.length > 0
      ? cleanSpeech[Math.floor(cleanSpeech.length * 0.5)]
      : 155;

  // Use 10th and 90th percentiles of sung samples to ignore stray octave outliers
  const singingMinHz =
    cleanSinging.length >= 4
      ? cleanSinging[Math.floor(cleanSinging.length * 0.1)]
      : Math.max(85, speechMedianHz * 0.88);
  const singingMaxHz =
    cleanSinging.length >= 4
      ? cleanSinging[Math.floor(cleanSinging.length * 0.9)]
      : Math.min(550, speechMedianHz * 2.1);

  // Target Sa sits roughly 20–30% above the singer's comfortable lower floor so that
  // Mandra Pa (0.75 * Sa) remains reachable and Taar Sa (2.0 * Sa) stays in range.
  const floorDerivedSa = singingMinHz / 0.78;
  const ceilingDerivedSa = singingMaxHz / 1.85;
  const targetSaHz =
    cleanSinging.length >= 6
      ? (floorDerivedSa * 0.65 + ceilingDerivedSa * 0.35)
      : speechMedianHz * 1.12;

  // Snap to closest standard Hindustani Sa preset
  let closestPreset = SA_PRESETS[4]; // C3 default
  let minDiff = Infinity;
  for (const preset of SA_PRESETS) {
    const diff = Math.abs(Math.log2(preset.frequencyHz / targetSaHz));
    if (diff < minDiff) {
      minDiff = diff;
      closestPreset = preset;
    }
  }

  let vocalRegister = 'Madhya Baritone';
  if (closestPreset.frequencyHz < 126) vocalRegister = 'Mandra-Madhya Bass';
  else if (closestPreset.frequencyHz <= 148) vocalRegister = 'Madhya Baritone';
  else if (closestPreset.frequencyHz <= 176) vocalRegister = 'Madhya Tenor';
  else if (closestPreset.frequencyHz <= 215) vocalRegister = 'Madhya Alto';
  else vocalRegister = 'Madhya-Taar Soprano';

  const rationale =
    cleanSinging.length >= 6
      ? `Your hummed and sung notes spanned ${Math.round(singingMinHz)}–${Math.round(singingMaxHz)} Hz (speech baseline ${Math.round(speechMedianHz)} Hz). Placing Sa at ${closestPreset.note} (${closestPreset.frequencyHz.toFixed(1)} Hz) keeps Mandra Pa (${(closestPreset.frequencyHz * 0.75).toFixed(0)} Hz) comfortable while giving room up to Taar Sa (${(closestPreset.frequencyHz * 2).toFixed(0)} Hz).`
      : `Based on your conversational baseline (${Math.round(speechMedianHz)} Hz) and vocal check, ${closestPreset.note} (${closestPreset.frequencyHz.toFixed(1)} Hz) offers a balanced center. Test it against the Tanpura and adjust if needed.`;

  return {
    speechMedianHz: Math.round(speechMedianHz * 10) / 10,
    singingMinHz: Math.round(singingMinHz * 10) / 10,
    singingMaxHz: Math.round(singingMaxHz * 10) / 10,
    recommendedSaHz: closestPreset.frequencyHz,
    recommendedSaNote: closestPreset.note,
    vocalRegister,
    rationale,
  };
}

export interface RagaProfile {
  id: string;
  name: string;
  thaat: string;
  timeOfDay: string;
  vadi: string;
  samvadi: string;
  aaroh: string[];
  avroh: string[];
  pakad: string[];
  allowedSwarIds: string[];
  mood: string;
  guidance: string;
}

export const RAGAS: Record<string, RagaProfile> = {
  bilawal: {
    id: 'bilawal',
    name: 'Raga Bilawal',
    thaat: 'Bilawal',
    timeOfDay: 'Morning (1st Prahar)',
    vadi: 'Dha',
    samvadi: 'Ga',
    aaroh: ['S', 'R', 'G', 'm', 'P', 'D', 'N', "S'"],
    avroh: ["S'", 'N', 'D', 'P', 'm', 'G', 'R', 'S'],
    pakad: ['G', 'R', 'G', 'P', 'D', 'N', "S'"],
    allowedSwarIds: ['S', 'R', 'G', 'm', 'P', 'D', 'N'],
    mood: 'Clear, foundational, luminous morning balance',
    guidance: 'All seven Shuddha swaras. Keep Ga and Ni crisp and well-centered.',
  },
  yaman: {
    id: 'yaman',
    name: 'Raga Yaman',
    thaat: 'Kalyan',
    timeOfDay: 'Early Evening (Sandhiprakash)',
    vadi: 'Ga',
    samvadi: 'Ni',
    aaroh: ['.N', 'R', 'G', 'M', 'D', 'N', "S'"],
    avroh: ["S'", 'N', 'D', 'P', 'M', 'G', 'R', 'S'],
    pakad: ['.N', 'R', 'G', 'R', 'S', 'P', 'M', 'G', 'R', 'S'],
    allowedSwarIds: ['S', 'R', 'G', 'M', 'P', 'D', 'N'],
    mood: 'Serene, expansive, devotional evening grace',
    guidance: 'Uses Tivra Madhyam (Ma॑). Often begins on Mandra Ni and highlights Ga and Ni.',
  },
  bhupali: {
    id: 'bhupali',
    name: 'Raga Bhupali',
    thaat: 'Kalyan',
    timeOfDay: 'Early Night (1st Prahar)',
    vadi: 'Ga',
    samvadi: 'Dha',
    aaroh: ['S', 'R', 'G', 'P', 'D', "S'"],
    avroh: ["S'", 'D', 'P', 'G', 'R', 'S'],
    pakad: ['G', 'R', 'S', '.D', 'S', 'R', 'G'],
    allowedSwarIds: ['S', 'R', 'G', 'P', 'D'],
    mood: 'Peaceful, open, meditative pentatonic clarity',
    guidance: 'Audav raga omitting Ma and Ni completely. Glide cleanly across Ga–Pa and Dha–Sa.',
  },
  bhairav: {
    id: 'bhairav',
    name: 'Raga Bhairav',
    thaat: 'Bhairav',
    timeOfDay: 'Dawn (Early Morning)',
    vadi: 'dha',
    samvadi: 're',
    aaroh: ['S', 'r', 'G', 'm', 'P', 'd', 'N', "S'"],
    avroh: ["S'", 'N', 'd', 'P', 'm', 'G', 'r', 'S'],
    pakad: ['S', 'G', 'm', 'P', 'd', 'P', 'G', 'm', 'r', 'S'],
    allowedSwarIds: ['S', 'r', 'G', 'm', 'P', 'd', 'N'],
    mood: 'Solemn, majestic, introspective dawn gravity',
    guidance: 'Features Komal Rishabh (re) and Komal Dhaivat (dha) with a gentle oscillation (andolan).',
  },
  kafi: {
    id: 'kafi',
    name: 'Raga Kafi',
    thaat: 'Kafi',
    timeOfDay: 'Late Evening / Spring',
    vadi: 'Pa',
    samvadi: 'Sa',
    aaroh: ['S', 'R', 'g', 'm', 'P', 'D', 'n', "S'"],
    avroh: ["S'", 'n', 'D', 'P', 'm', 'g', 'R', 'S'],
    pakad: ['S', 'R', 'g', 'm', 'P', 'm', 'g', 'R', 'S'],
    allowedSwarIds: ['S', 'R', 'g', 'm', 'P', 'D', 'n'],
    mood: 'Lyrical, earthy, expressive semi-classical warmth',
    guidance: 'Uses Komal Gandhar (ga) and Komal Nishad (ni) paired with Shuddha Re and Dha.',
  },
};
