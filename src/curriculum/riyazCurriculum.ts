import { centsBetweenFrequencies, swarTokenToFrequency } from '../music/hindustaniTheory';

export type ChallengeMode =
  | 'sustain'
  | 'transition'
  | 'meend'
  | 'alankar'
  | 'raga'
  | 'bandish'
  | 'taan';

export interface RiyazChallenge {
  id: string;
  level: number;
  title: string;
  subtitle: string;
  mode: ChallengeMode;
  ragaId: string;
  targetSequence: string[]; // Tokens e.g. ['S'], ['S', 'R', 'G'], ['.N', 'R', 'G', 'M', 'D', 'N', "S'"]
  lyrics?: string[];        // Optional Bandish syllables aligned with targetSequence
  noteDurationMs: number;   // Reference tempo per note
  targetHoldSeconds: number;
  requiredAccuracy: number; // Minimum % accuracy to pass (real mic evaluation)
  requiredStability: number; // Minimum % pitch stability
  guidance: string;
}

export interface LevelInfo {
  level: number;
  name: string;
  sanskritTitle: string;
  description: string;
  unlockRequirementText: string;
}

export const RIYAZ_LEVELS: LevelInfo[] = [
  {
    level: 1,
    name: 'Swar Foundation',
    sanskritTitle: 'Swara Sthapana',
    description: 'Anchor each of the seven pure swaras against the Tanpura drone for 5 steady seconds.',
    unlockRequirementText: 'Starting Level',
  },
  {
    level: 2,
    name: 'Swar Transitions',
    sanskritTitle: 'Aaroh & Avroh',
    description: 'Link adjacent swaras cleanly across ascending and descending octave scales.',
    unlockRequirementText: 'Complete 4 Level 1 challenges with ≥72% accuracy',
  },
  {
    level: 3,
    name: 'Voice Control',
    sanskritTitle: 'Dam & Meend',
    description: 'Build breath endurance on sustained notes and execute smooth continuous meend glides.',
    unlockRequirementText: 'Complete 3 Level 2 transitions with ≥75% accuracy',
  },
  {
    level: 4,
    name: 'Alankars',
    sanskritTitle: 'Paltas & Permutations',
    description: 'Develop vocal agility through symmetrical ascending and descending swara patterns.',
    unlockRequirementText: 'Complete 3 Level 3 control exercises',
  },
  {
    level: 5,
    name: 'Raga Training',
    sanskritTitle: 'Raga Darshan',
    description: 'Internalize the grammar, pakad, and microtonal character of Yaman, Bhupali, Bhairav, and Kafi.',
    unlockRequirementText: 'Complete 3 Level 4 alankars',
  },
  {
    level: 6,
    name: 'Bandish Training',
    sanskritTitle: 'Chhota Khayal',
    description: 'Sing teacher-verified traditional bandish phrases with accurate intonation and phrase structure.',
    unlockRequirementText: 'Complete 3 Level 5 raga studies',
  },
  {
    level: 7,
    name: 'Advanced Riyaz',
    sanskritTitle: 'Taan & Vistaar',
    description: 'Master rapid taans, bol-taan phrasing, and structured raga improvisation.',
    unlockRequirementText: 'Complete 2 Level 6 bandish compositions',
  },
];

export const RIYAZ_CHALLENGES: RiyazChallenge[] = [
  // LEVEL 1: Swar Foundation (Hold each swar for 5 seconds)
  {
    id: 'l1_sa',
    level: 1,
    title: 'Hold Shadja (Sa)',
    subtitle: '5s Tonic Grounding',
    mode: 'sustain',
    ragaId: 'bilawal',
    targetSequence: ['S'],
    noteDurationMs: 2500,
    targetHoldSeconds: 5,
    requiredAccuracy: 72,
    requiredStability: 65,
    guidance: 'Listen to the Tanpura and merge your voice into Sa without vibrato or wobble.',
  },
  {
    id: 'l1_re',
    level: 1,
    title: 'Hold Shuddha Rishabh (Re)',
    subtitle: '5s Second Degree',
    mode: 'sustain',
    ragaId: 'bilawal',
    targetSequence: ['R'],
    noteDurationMs: 2500,
    targetHoldSeconds: 5,
    requiredAccuracy: 72,
    requiredStability: 65,
    guidance: 'Hear Sa internally first, then step upward a full whole tone (9:8 ratio) to Re.',
  },
  {
    id: 'l1_ga',
    level: 1,
    title: 'Hold Shuddha Gandhar (Ga)',
    subtitle: '5s Resonant Third',
    mode: 'sustain',
    ragaId: 'bilawal',
    targetSequence: ['G'],
    noteDurationMs: 2500,
    targetHoldSeconds: 5,
    requiredAccuracy: 72,
    requiredStability: 65,
    guidance: 'Shuddha Ga sits in a pure 5:4 harmonic ratio with Sa—listen for the beatless ring.',
  },
  {
    id: 'l1_ma',
    level: 1,
    title: 'Hold Shuddha Madhyam (ma)',
    subtitle: '5s Fourth Degree',
    mode: 'sustain',
    ragaId: 'bilawal',
    targetSequence: ['m'],
    noteDurationMs: 2500,
    targetHoldSeconds: 5,
    requiredAccuracy: 72,
    requiredStability: 65,
    guidance: 'Place Shuddha ma softly just one semitone above Ga without pushing the throat.',
  },
  {
    id: 'l1_pa',
    level: 1,
    title: 'Hold Pancham (Pa)',
    subtitle: '5s Perfect Fifth Anchor',
    mode: 'sustain',
    ragaId: 'bilawal',
    targetSequence: ['P'],
    noteDurationMs: 2500,
    targetHoldSeconds: 5,
    requiredAccuracy: 74,
    requiredStability: 68,
    guidance: 'Match the Pa string of the Tanpura directly for a rock-solid 3:2 consonance.',
  },
  {
    id: 'l1_dha',
    level: 1,
    title: 'Hold Shuddha Dhaivat (Dha)',
    subtitle: '5s Sixth Degree',
    mode: 'sustain',
    ragaId: 'bilawal',
    targetSequence: ['D'],
    noteDurationMs: 2500,
    targetHoldSeconds: 5,
    requiredAccuracy: 72,
    requiredStability: 65,
    guidance: 'Keep the jaw relaxed as you ascend above Pa; avoid letting Dha drift flat.',
  },
  {
    id: 'l1_ni',
    level: 1,
    title: 'Hold Shuddha Nishad (Ni)',
    subtitle: '5s Leading Seventh',
    mode: 'sustain',
    ragaId: 'bilawal',
    targetSequence: ['N'],
    noteDurationMs: 2500,
    targetHoldSeconds: 5,
    requiredAccuracy: 72,
    requiredStability: 65,
    guidance: 'Shuddha Ni sits brightly just below Taar Sa—keep breath support steady.',
  },
  {
    id: 'l1_taar_sa',
    level: 1,
    title: 'Hold Taar Shadja (Sa\')',
    subtitle: '5s Upper Octave Tonic',
    mode: 'sustain',
    ragaId: 'bilawal',
    targetSequence: ["S'"],
    noteDurationMs: 2500,
    targetHoldSeconds: 5,
    requiredAccuracy: 72,
    requiredStability: 65,
    guidance: 'Focus resonance lightly forward toward the mask to hit Taar Sa cleanly without strain.',
  },

  // LEVEL 2: Swar Transitions
  {
    id: 'l2_srg',
    level: 2,
    title: 'Trigram: Sa Re Ga',
    subtitle: 'Clean Stepwise Ascent',
    mode: 'transition',
    ragaId: 'bilawal',
    targetSequence: ['S', 'R', 'G', 'R', 'S'],
    noteDurationMs: 1100,
    targetHoldSeconds: 6,
    requiredAccuracy: 74,
    requiredStability: 68,
    guidance: 'Give equal clarity and weight to each swar without sliding unconsciously.',
  },
  {
    id: 'l2_srgm',
    level: 2,
    title: 'Tetrachord: Sa Re Ga ma',
    subtitle: 'Poorvang Phrase',
    mode: 'transition',
    ragaId: 'bilawal',
    targetSequence: ['S', 'R', 'G', 'm', 'G', 'R', 'S'],
    noteDurationMs: 1000,
    targetHoldSeconds: 7,
    requiredAccuracy: 74,
    requiredStability: 68,
    guidance: 'Mind the half-step interval between Ga and Shuddha ma on both ascent and descent.',
  },
  {
    id: 'l2_aaroh',
    level: 2,
    title: 'Complete Bilawal Aaroh',
    subtitle: 'Full Ascending Octave',
    mode: 'transition',
    ragaId: 'bilawal',
    targetSequence: ['S', 'R', 'G', 'm', 'P', 'D', 'N', "S'"],
    noteDurationMs: 950,
    targetHoldSeconds: 8,
    requiredAccuracy: 75,
    requiredStability: 68,
    guidance: 'Sing S R G m P D N Sa\' in one composed breath, landing squarely on Taar Sa.',
  },
  {
    id: 'l2_avroh',
    level: 2,
    title: 'Complete Bilawal Avroh',
    subtitle: 'Full Descending Octave',
    mode: 'transition',
    ragaId: 'bilawal',
    targetSequence: ["S'", 'N', 'D', 'P', 'm', 'G', 'R', 'S'],
    noteDurationMs: 950,
    targetHoldSeconds: 8,
    requiredAccuracy: 75,
    requiredStability: 68,
    guidance: 'Descend gracefully from Taar Sa down to Madhya Sa without sagging on Dha or Re.',
  },

  // LEVEL 3: Voice Control
  {
    id: 'l3_breath_sa',
    level: 3,
    title: 'Sustained Shadja Breath',
    subtitle: '10s Steady Endurance',
    mode: 'sustain',
    ragaId: 'bilawal',
    targetSequence: ['S'],
    noteDurationMs: 3000,
    targetHoldSeconds: 10,
    requiredAccuracy: 78,
    requiredStability: 74,
    guidance: 'Take a silent diaphragmatic breath and hold Sa for 10 continuous seconds with <12¢ drift.',
  },
  {
    id: 'l3_breath_pa',
    level: 3,
    title: 'Pancham Stability Hold',
    subtitle: '8s Pure Fifth Control',
    mode: 'sustain',
    ragaId: 'bilawal',
    targetSequence: ['P'],
    noteDurationMs: 3000,
    targetHoldSeconds: 8,
    requiredAccuracy: 78,
    requiredStability: 74,
    guidance: 'Hold Pa at medium dynamic—focus on steady tone rather than volume.',
  },
  {
    id: 'l3_meend_sg',
    level: 3,
    title: 'Meend: Sa to Ga Glide',
    subtitle: 'Connected Microtonal Sweep',
    mode: 'meend',
    ragaId: 'bhupali',
    targetSequence: ['S', 'G', 'S'],
    noteDurationMs: 1800,
    targetHoldSeconds: 6,
    requiredAccuracy: 74,
    requiredStability: 65,
    guidance: 'Glide smoothly from Sa up to Ga and back without breaking the vowel stream.',
  },
  {
    id: 'l3_meend_ps',
    level: 3,
    title: 'Meend: Pa to Taar Sa',
    subtitle: 'Upper Register Glide',
    mode: 'meend',
    ragaId: 'bhupali',
    targetSequence: ['P', "S'", 'P'],
    noteDurationMs: 1800,
    targetHoldSeconds: 6,
    requiredAccuracy: 74,
    requiredStability: 65,
    guidance: 'Carry Pa smoothly upward to Taar Sa in a single unbroken arc, then release back to Pa.',
  },

  // LEVEL 4: Alankars
  {
    id: 'l4_alankar_pairs',
    level: 4,
    title: 'Alankar 1: Stepwise Pairs',
    subtitle: 'SR RG Gm mP PD DN NS\'',
    mode: 'alankar',
    ragaId: 'bilawal',
    targetSequence: ['S', 'R', 'R', 'G', 'G', 'm', 'm', 'P', 'P', 'D', 'D', 'N', 'N', "S'"],
    noteDurationMs: 650,
    targetHoldSeconds: 9,
    requiredAccuracy: 75,
    requiredStability: 68,
    guidance: 'Articulate each pair crisply in aakaram (Aa) or sargam without slurring repeated notes.',
  },
  {
    id: 'l4_alankar_triplets',
    level: 4,
    title: 'Alankar 2: Ascending Triplets',
    subtitle: 'SRG RGm GmP mPD PDN DNS\'',
    mode: 'alankar',
    ragaId: 'bilawal',
    targetSequence: ['S', 'R', 'G', 'R', 'G', 'm', 'G', 'm', 'P', 'm', 'P', 'D', 'P', 'D', 'N', 'D', 'N', "S'"],
    noteDurationMs: 600,
    targetHoldSeconds: 11,
    requiredAccuracy: 75,
    requiredStability: 68,
    guidance: 'Maintain even tempo across three-note groups while stepping up the scale.',
  },
  {
    id: 'l4_alankar_quads',
    level: 4,
    title: 'Alankar 3: Four-Note Permutations',
    subtitle: 'SRGm RGmP GmPD mPDN PDNS\'',
    mode: 'alankar',
    ragaId: 'bilawal',
    targetSequence: ['S', 'R', 'G', 'm', 'R', 'G', 'm', 'P', 'G', 'm', 'P', 'D', 'm', 'P', 'D', 'N', 'P', 'D', 'N', "S'"],
    noteDurationMs: 560,
    targetHoldSeconds: 11,
    requiredAccuracy: 75,
    requiredStability: 68,
    guidance: 'Accent beat 1 of each 4-swar pattern gently to lock into Chautaal/Teentaal pulse.',
  },
  {
    id: 'l4_alankar_mirror',
    level: 4,
    title: 'Alankar 4: Mirror Pendulum',
    subtitle: 'SRS RGR GmG mPm PDP DND NS\'N',
    mode: 'alankar',
    ragaId: 'bilawal',
    targetSequence: ['S', 'R', 'S', 'R', 'G', 'R', 'G', 'm', 'G', 'm', 'P', 'm', 'P', 'D', 'P', 'D', 'N', 'D', 'N', "S'", 'N'],
    noteDurationMs: 560,
    targetHoldSeconds: 12,
    requiredAccuracy: 76,
    requiredStability: 68,
    guidance: 'Touch the upper neighbor cleanly and return to center pitch on every triplet.',
  },

  // LEVEL 5: Raga Training
  {
    id: 'l5_yaman',
    level: 5,
    title: 'Raga Yaman: Kalyan Grammar',
    subtitle: 'Tivra Ma (Ma॑) & Mandra Ni Lead-in',
    mode: 'raga',
    ragaId: 'yaman',
    targetSequence: ['.N', 'R', 'G', 'M', 'D', 'N', "S'", 'N', 'D', 'P', 'M', 'G', 'R', 'S'],
    noteDurationMs: 850,
    targetHoldSeconds: 12,
    requiredAccuracy: 76,
    requiredStability: 70,
    guidance: 'Start gently on Mandra Ni, elevate Tivra Ma cleanly above Shuddha Ma, and resolve on Sa.',
  },
  {
    id: 'l5_bhupali',
    level: 5,
    title: 'Raga Bhupali: Audav Clarity',
    subtitle: 'Five-Note Kalyan Pentatonic',
    mode: 'raga',
    ragaId: 'bhupali',
    targetSequence: ['S', 'R', 'G', 'P', 'D', "S'", 'D', 'P', 'G', 'R', 'S'],
    noteDurationMs: 850,
    targetHoldSeconds: 10,
    requiredAccuracy: 76,
    requiredStability: 70,
    guidance: 'Omit Ma and Ni completely. Let the Ga–Pa and Dha–Sa leaps sound effortless.',
  },
  {
    id: 'l5_bhairav',
    level: 5,
    title: 'Raga Bhairav: Dawn Gravity',
    subtitle: 'Komal Rishabh (re) & Komal Dhaivat (dha)',
    mode: 'raga',
    ragaId: 'bhairav',
    targetSequence: ['S', 'r', 'G', 'm', 'P', 'd', 'N', "S'", 'N', 'd', 'P', 'm', 'G', 'r', 'S'],
    noteDurationMs: 900,
    targetHoldSeconds: 13,
    requiredAccuracy: 76,
    requiredStability: 68,
    guidance: 'Hold Komal re and Komal dha slightly low and solemn with steady calm phrasing.',
  },
  {
    id: 'l5_kafi',
    level: 5,
    title: 'Raga Kafi: Lyrical Chalan',
    subtitle: 'Komal Gandhar (ga) & Komal Nishad (ni)',
    mode: 'raga',
    ragaId: 'kafi',
    targetSequence: ['S', 'R', 'g', 'm', 'P', 'D', 'n', "S'", 'n', 'D', 'P', 'm', 'g', 'R', 'S'],
    noteDurationMs: 850,
    targetHoldSeconds: 13,
    requiredAccuracy: 76,
    requiredStability: 70,
    guidance: 'Keep Shuddha Re and Shuddha Dha bright while softening Komal ga and Komal ni.',
  },

  // LEVEL 6: Bandish Training (Teacher-verified traditional compositions)
  {
    id: 'l6_yaman_bandish',
    level: 6,
    title: 'Yaman Bandish: "Eri Aali Piya Bin"',
    subtitle: 'Teentaal Sthayi Phrase',
    mode: 'bandish',
    ragaId: 'yaman',
    targetSequence: ['P', 'M', 'G', 'R', 'G', 'R', 'S', '.N', 'R', 'G', 'M', 'P', 'G', 'R', 'S'],
    lyrics: ['E-', 'ri', 'aa-', 'li', 'pi-', 'ya', 'bin', 'sa-', 'khi', 'kal', 'na', 'pa-', 'da-', 'ta', 'mo-he'],
    noteDurationMs: 750,
    targetHoldSeconds: 11,
    requiredAccuracy: 77,
    requiredStability: 70,
    guidance: 'Sing the phrase rhythmically in even beats, highlighting the descent from Pa–Ma॑–Ga–Re.',
  },
  {
    id: 'l6_bhupali_bandish',
    level: 6,
    title: 'Bhupali Bandish: "Jab Se Tum San"',
    subtitle: 'Teentaal Sthayi Phrase',
    mode: 'bandish',
    ragaId: 'bhupali',
    targetSequence: ['G', 'R', 'S', '.D', 'S', 'R', 'G', 'P', 'G', 'D', 'P', 'G', 'R', 'S'],
    lyrics: ['Jab', 'se', 'tum', 'san', 'laa-', 'gi', 'la-', 'gan', 'mo-', 'ri', 're', 'pi-', 'ya', 'wa'],
    noteDurationMs: 750,
    targetHoldSeconds: 11,
    requiredAccuracy: 77,
    requiredStability: 70,
    guidance: 'Lean lovingly into Vadi Ga and dip cleanly to Mandra Dha before resolving on Sa.',
  },
  {
    id: 'l6_bhairav_bandish',
    level: 6,
    title: 'Bhairav Bandish: "Jago Mohan Pyaare"',
    subtitle: 'Teentaal Morning Sthayi',
    mode: 'bandish',
    ragaId: 'bhairav',
    targetSequence: ['S', 'G', 'm', 'P', 'd', 'P', 'm', 'G', 'm', 'r', 'S'],
    lyrics: ['Jaa-', 'go', 'mo-', 'han', 'pyaa-', 're', 'bho-', 'ra', 'bha-', 'yi', 're'],
    noteDurationMs: 850,
    targetHoldSeconds: 10,
    requiredAccuracy: 77,
    requiredStability: 70,
    guidance: 'Keep the morning invocation unhurried—linger on Komal dha and Komal re.',
  },

  // LEVEL 7: Advanced Riyaz
  {
    id: 'l7_sapaat_taan',
    level: 7,
    title: 'Sapaat Taan (Rapid Octave Run)',
    subtitle: 'Double-Tempo Aaroh & Avroh',
    mode: 'taan',
    ragaId: 'yaman',
    targetSequence: ['.N', 'R', 'G', 'M', 'P', 'D', 'N', "S'", 'N', 'D', 'P', 'M', 'G', 'R', 'S'],
    noteDurationMs: 380,
    targetHoldSeconds: 6,
    requiredAccuracy: 78,
    requiredStability: 68,
    guidance: 'Use light abdominal impulse in Aakaram so every swar sparkles clearly at brisk tempo.',
  },
  {
    id: 'l7_koot_taan',
    level: 7,
    title: 'Koot Taan (Zigzag Ornamentation)',
    subtitle: 'Yaman Vakra Run',
    mode: 'taan',
    ragaId: 'yaman',
    targetSequence: ['.N', 'R', 'G', 'R', 'G', 'M', 'P', 'M', 'D', 'N', 'D', "S'", 'N', 'D', 'P', 'M', 'G', 'R', 'S'],
    noteDurationMs: 420,
    targetHoldSeconds: 8,
    requiredAccuracy: 78,
    requiredStability: 68,
    guidance: 'Preserve crisp pitch centers even on rapid directional turns.',
  },
  {
    id: 'l7_yaman_vistaar',
    level: 7,
    title: 'Alap & Vistaar Improvisation',
    subtitle: 'Expressive Raga Development',
    mode: 'taan',
    ragaId: 'yaman',
    targetSequence: ['.N', 'R', 'G', 'R', 'S', 'G', 'M', 'P', 'M', 'G', 'M', 'D', 'N', "S'", 'R', 'G', 'R', 'S'],
    noteDurationMs: 850,
    targetHoldSeconds: 14,
    requiredAccuracy: 80,
    requiredStability: 72,
    guidance: 'Shape phrases with breath pauses and microtonal touches while honoring Yaman scale purity.',
  },
];

export interface ChallengeEvaluation {
  accuracyScore: number;   // 0..100
  stabilityScore: number;  // 0..100
  centsBias: number;       // Average signed cents offset (-200..200)
  sustainedSeconds: number;
  voicedFrames: number;
  passed: boolean;
  feedbackSummary: string;
}

/**
 * Evaluates a user's live microphone pitch trace against a RiyazChallenge's target swar sequence.
 * Uses real recorded voiced frequencies relative to the user's Sa—never simulated.
 */
export function evaluateChallengePerformance(
  challenge: RiyazChallenge,
  saHz: number,
  recordedFrequencies: { frequencyHz: number | null; timestamp: number }[],
  elapsedSeconds: number
): ChallengeEvaluation {
  const voiced = recordedFrequencies.filter((f) => f.frequencyHz !== null) as {
    frequencyHz: number;
    timestamp: number;
  }[];

  if (voiced.length < 8) {
    return {
      accuracyScore: 0,
      stabilityScore: 0,
      centsBias: 0,
      sustainedSeconds: 0,
      voicedFrames: voiced.length,
      passed: false,
      feedbackSummary:
        'Too few voiced frames were captured. Sing closer to the microphone and keep room noise low.',
    };
  }

  const targetFreqs = challenge.targetSequence.map((token) => swarTokenToFrequency(token, saHz));

  // For single-note sustain challenges, measure closeness to the target swar + continuous hold.
  // For multi-note sequences, match each voiced frame to the nearest target swar in the phrase
  // AND check phrase coverage across the sequence!
  let totalErrorCentsAbs = 0;
  let totalSignedCents = 0;
  const coveredTargets = new Set<number>();
  const signedErrors: number[] = [];

  for (const frame of voiced) {
    let bestDiff = Infinity;
    let bestIdx = 0;
    targetFreqs.forEach((tf, idx) => {
      const diff = centsBetweenFrequencies(frame.frequencyHz, tf);
      if (Math.abs(diff) < Math.abs(bestDiff)) {
        bestDiff = diff;
        bestIdx = idx;
      }
    });

    totalErrorCentsAbs += Math.abs(bestDiff);
    totalSignedCents += bestDiff;
    signedErrors.push(bestDiff);

    if (Math.abs(bestDiff) <= 38) {
      coveredTargets.add(bestIdx);
    }
  }

  const meanAbsCents = totalErrorCentsAbs / voiced.length;
  const centsBias = Math.max(-200, Math.min(200, Math.round(totalSignedCents / voiced.length)));

  // Pitch accuracy: 0 cents -> 100%, 50 cents -> 50%, 100+ cents -> 0%
  const rawPitchScore = Math.max(0, Math.min(100, 100 - meanAbsCents * 1.15));

  // Phrase coverage bonus/penalty for multi-note sequences
  const coverageRatio = coveredTargets.size / targetFreqs.length;
  const accuracyScore =
    targetFreqs.length > 1
      ? Math.round(rawPitchScore * 0.72 + coverageRatio * 100 * 0.28)
      : Math.round(rawPitchScore);

  // Pitch stability: frame-to-frame delta jitter in cents
  let deltaSum = 0;
  for (let i = 1; i < voiced.length; i++) {
    const dt = voiced[i].timestamp - voiced[i - 1].timestamp;
    if (dt < 160) {
      deltaSum += Math.abs(centsBetweenFrequencies(voiced[i].frequencyHz, voiced[i - 1].frequencyHz));
    }
  }
  const avgFrameJitter = voiced.length > 1 ? deltaSum / (voiced.length - 1) : 25;
  const stabilityScore = Math.max(0, Math.min(100, Math.round(100 - avgFrameJitter * 2.4)));

  // Approximate sustained active singing time (~32ms per frame)
  const sustainedSeconds = Math.round((voiced.length * 0.032) * 10) / 10;
  const meetsDuration =
    challenge.mode === 'sustain'
      ? sustainedSeconds >= Math.max(2.5, challenge.targetHoldSeconds * 0.65)
      : elapsedSeconds >= Math.max(2.5, challenge.targetHoldSeconds * 0.5);

  const passed =
    accuracyScore >= challenge.requiredAccuracy &&
    stabilityScore >= challenge.requiredStability &&
    meetsDuration;

  let feedbackSummary = '';
  if (passed) {
    feedbackSummary = `Strong Riyaz—${accuracyScore}% pitch accuracy and ${stabilityScore}% vocal stability.`;
  } else if (!meetsDuration) {
    feedbackSummary = `Hold the exercise longer (${sustainedSeconds}s captured vs ${challenge.targetHoldSeconds}s goal).`;
  } else if (accuracyScore < challenge.requiredAccuracy) {
    const tendency = centsBias > 12 ? 'tending slightly sharp' : centsBias < -12 ? 'tending slightly flat' : 'drifting across notes';
    feedbackSummary = `Your voice was ${tendency} (${centsBias > 0 ? '+' : ''}${centsBias}¢). Listen once more to the reference audio and try again.`;
  } else {
    feedbackSummary = `Pitch center was close, but steadiness (${stabilityScore}%) needs ${challenge.requiredStability}%+ to unlock progression.`;
  }

  return {
    accuracyScore,
    stabilityScore,
    centsBias,
    sustainedSeconds,
    voicedFrames: voiced.length,
    passed,
    feedbackSummary,
  };
}
