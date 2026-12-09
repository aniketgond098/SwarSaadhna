import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  waitForPendingWrites,
  where,
} from 'firebase/firestore';
import {
  ACADEMY_MODULES,
  ALL_CURRICULUM_LESSONS,
} from '../curriculum/academyCurriculum';
import { SEMI_CLASSICAL_TECHNIQUES } from '../curriculum/semiClassicalStudioData';
import { TAAL_CATALOG } from '../curriculum/taalData';
import {
  OperationType,
  auth,
  db,
  ensureAnonymousAuth,
  getLastAuthError,
  handleFirestoreError,
  isAuthConfigDisabledError,
  isOfflineOrNetworkError,
} from '../lib/firebase';
import {
  DEFAULT_PROFILE,
  SyncStatus,
  loadLocalStore,
  sanitizeId,
  sanitizeProfileForFirestore,
} from './progressService';

export type RiyazModeKey = 'quick_10' | 'standard' | 'extended_30' | 'custom';

export interface GuidedRiyazStep {
  id: string;
  slot: 'morning' | 'evening';
  title: string;
  focusLabel: string;
  defaultMinutes: number;
  minutes: number;
  hindiInstruction: string;
  audioTokens?: string[];
  linkedChallengeId?: string;
  linkedSubTab?: 'pitch' | 'semi_classical' | 'taal';
}

export interface LearningPreferencesRecord {
  learnerLevel: string;
  primaryGoal: string;
  secondaryFocus: string;
  lessonLanguage: string;
  morningPlanMinutes: number;
  eveningPlanMinutes: number;
  customMorningDurations: Record<string, number>;
  customEveningDurations: Record<string, number>;
  activeWeek: number;
  activeSongId: string;
  updatedAtMs: number;
}

export interface LessonProgressRecord {
  lessonId: string;
  moduleWeek: number;
  category: 'curriculum' | 'semi_classical' | 'taal';
  completed: boolean;
  completedWithoutMic: boolean;
  practiceNotes: string;
  practiceSeconds: number;
  updatedAtMs: number;
}

export type SongLearningStatus = 'not_started' | 'learning' | 'completed';

export interface SongProgressRecord {
  songId: string;
  status: SongLearningStatus;
  completedPhrases: string[];
  bookmarkedPhrases: string[];
  difficultPhrases: string[];
  personalNotes: string;
  practiceCount: number;
  updatedAtMs: number;
}

export interface RiyazPlanRunRecord {
  id: string;
  slot: 'morning' | 'evening';
  modeLabel: string;
  plannedMinutes: number;
  actualMinutes: number;
  completedStepsCount: number;
  totalStepsCount: number;
  notes: string;
  dateStr: string;
  createdAtIso: string;
}

export type DiaryDifficulty = 'easy' | 'moderate' | 'challenging';

export interface DiaryEntryRecord {
  entryId: string;
  dateStr: string;
  slot: 'morning' | 'evening' | 'flexible';
  exercisesText: string;
  durationMinutes: number;
  songId: string;
  songTitle: string;
  songPhrase: string;
  difficulty: DiaryDifficulty;
  confidenceRating: number; // 1..5
  personalNotes: string;
  nextTarget: string;
  revisionNeeded: boolean;
  createdAtIso: string;
  updatedAtIso: string;
  updatedAtMs: number;
}

export interface AcademyStore {
  preferences: LearningPreferencesRecord;
  lessonProgress: Record<string, LessonProgressRecord>;
  songProgress: Record<string, SongProgressRecord>;
  riyazPlans: RiyazPlanRunRecord[];
  diaryEntries: DiaryEntryRecord[];
}

export interface AcademySyncMeta {
  pendingPrefSync: boolean;
  pendingLessonIds: string[];
  pendingSongIds: string[];
  pendingPlanIds: string[];
  syncedPlanIds: string[];
  pendingDiaryIds: string[];
  deletedDiaryIds: string[];
  lastSyncedAtMs: number;
}

export const DEFAULT_PREFERENCES: LearningPreferencesRecord = {
  learnerLevel: 'Beginner',
  primaryGoal: 'Bollywood Singing',
  secondaryFocus: 'Semi-Classical Bollywood',
  lessonLanguage: 'hi',
  morningPlanMinutes: 20,
  eveningPlanMinutes: 25,
  customMorningDurations: {},
  customEveningDurations: {},
  activeWeek: 1,
  activeSongId: 'ek-pyaar-ka-nagma',
  updatedAtMs: 0,
};

export function createInitialAcademyStore(): AcademyStore {
  return {
    preferences: { ...DEFAULT_PREFERENCES },
    lessonProgress: {},
    songProgress: {},
    riyazPlans: [],
    diaryEntries: [],
  };
}

const DEFAULT_ACADEMY_META: AcademySyncMeta = {
  pendingPrefSync: false,
  pendingLessonIds: [],
  pendingSongIds: [],
  pendingPlanIds: [],
  syncedPlanIds: [],
  pendingDiaryIds: [],
  deletedDiaryIds: [],
  lastSyncedAtMs: 0,
};

const ACADEMY_STORE_LS_KEY = 'svarasadhana_academy_store_v1';
const ACADEMY_META_LS_KEY = 'svarasadhana_academy_meta_v1';
const ACADEMY_IDB_NAME = 'svarasadhana_academy_db_v1';
const ACADEMY_IDB_VERSION = 1;
const ACADEMY_IDB_DATA = 'academy_data';
const ACADEMY_IDB_META = 'academy_meta';
const ACADEMY_BROADCAST_CHANNEL = 'svarasadhana_academy_sync_v1';

export const MORNING_BASE_STEPS: Omit<GuidedRiyazStep, 'minutes'>[] = [
  {
    id: 'm_breathing',
    slot: 'morning',
    title: 'Abdominal Breathing',
    focusLabel: 'Voice & Breath Opening',
    defaultMinutes: 3,
    hindiInstruction:
      'आराम से बैठें। नाक से शांत गहरी सांस पेट में लें (कंधे न उठाएं) और धीरे-धीरे "स्स..." की आवाज़ के साथ छोड़ें।',
    linkedSubTab: 'semi_classical',
  },
  {
    id: 'm_humming',
    slot: 'morning',
    title: 'Humming & Omkar',
    focusLabel: 'Gentle Vocal Warm-up',
    defaultMinutes: 3,
    hindiInstruction:
      'होंठ हल्के बंद रखकर अपने सा पर "म्म्म्..." गुनगुनाएं, फिर बिल्कुल नर्म "ओऽऽम्" बोलें। गले पर ज़ोर न दें।',
    audioTokens: ['S'],
    linkedSubTab: 'pitch',
  },
  {
    id: 'm_steady_sa',
    slot: 'morning',
    title: 'Steady Sa & Pa Grounding',
    focusLabel: 'Pitch Center',
    defaultMinutes: 5,
    hindiInstruction:
      'तानपूरे के साथ सा और प को सीधी रेखा की तरह बिना हिलाए टिकाकर रखें। कान से सुर की गूंज मिलाएं।',
    audioTokens: ['S', 'P', 'S'],
    linkedChallengeId: 'l1_sa',
    linkedSubTab: 'pitch',
  },
  {
    id: 'm_alankars',
    slot: 'morning',
    title: 'Simple Alankars',
    focusLabel: 'Scale Fluency',
    defaultMinutes: 5,
    hindiInstruction:
      'सा रे ग म प ध नि सां और अलंकार 1–3 को बिल्कुल धीमे, साफ़ और बराबर गति में सरगम के साथ गाएं।',
    audioTokens: ['S', 'R', 'G', 'm', 'P', 'D', 'N', "S'"],
    linkedChallengeId: 'l4_alankar_pairs',
    linkedSubTab: 'pitch',
  },
  {
    id: 'm_aakar',
    slot: 'morning',
    title: 'Aakar ("Aa") Resonance',
    focusLabel: 'Open Tone',
    defaultMinutes: 4,
    hindiInstruction:
      'अब वही आरोह-अवरोह और छोटे पैटर्न खुले "आ..." के स्वर में गाएं। जबड़ा आराम से खुला रखें।',
    audioTokens: ['S', 'R', 'G', 'm', 'P', 'm', 'G', 'R', 'S'],
    linkedSubTab: 'semi_classical',
  },
];

export const EVENING_BASE_STEPS: Omit<GuidedRiyazStep, 'minutes'>[] = [
  {
    id: 'e_warmup',
    slot: 'evening',
    title: 'Gentle Evening Warm-up',
    focusLabel: 'Reset Throat & Mind',
    defaultMinutes: 3,
    hindiInstruction:
      'दिन भर की थकान उतारने के लिए 3 मिनट हल्की हमिंग और तानपूरे के साथ शांत सा का स्पर्श करें।',
    audioTokens: ['S'],
    linkedSubTab: 'pitch',
  },
  {
    id: 'e_alankars',
    slot: 'evening',
    title: 'Alankars & Intervals',
    focusLabel: 'Agility',
    defaultMinutes: 6,
    hindiInstruction:
      'अलंकार 2, 3 और मिरर पैटर्न को सरगम तथा आकार दोनों में साफ सुरों के साथ दोहराएं।',
    audioTokens: ['S', 'R', 'G', 'R', 'G', 'm', 'G', 'm', 'P'],
    linkedChallengeId: 'l4_alankar_triplets',
    linkedSubTab: 'pitch',
  },
  {
    id: 'e_taal',
    slot: 'evening',
    title: 'Taal & Rhythm Drill',
    focusLabel: 'Dadra / Keharwa Timing',
    defaultMinutes: 5,
    hindiInstruction:
      'दादरा (6 मात्रा) या कहरवा (8 मात्रा) चलाएं और मात्रा 1 (सम) पर ताली बजाकर सरगम को ताल में बिठाएं।',
    linkedSubTab: 'taal',
  },
  {
    id: 'e_ornaments',
    slot: 'evening',
    title: 'Meend & Murki Practice',
    focusLabel: 'Semi-Classical Polish',
    defaultMinutes: 4,
    hindiInstruction:
      'सा से ग का मींड और ग-म-ग-रे-सा जैसी छोटी मुर्कियां पहले धीमी गति में साफ़ बोलने का अभ्यास करें।',
    audioTokens: ['S', 'R', 'G', 'R', 'S'],
    linkedSubTab: 'semi_classical',
  },
  {
    id: 'e_song',
    slot: 'evening',
    title: 'Bollywood Song Practice',
    focusLabel: 'Phrase Application & Expression',
    defaultMinutes: 7,
    hindiInstruction:
      'अपने सक्रिय बॉलीवुड गाने की 1–2 कठिन पंक्तियाँ चुनें — पहले गुनगुनाएं, फिर लय और भाव के साथ गाएं।',
    linkedSubTab: 'semi_classical',
  },
];

export function getMorningRiyazSteps(
  mode: RiyazModeKey,
  customDurations?: Record<string, number>
): GuidedRiyazStep[] {
  const quickMap: Record<string, number> = {
    m_breathing: 2,
    m_humming: 2,
    m_steady_sa: 2,
    m_alankars: 2,
    m_aakar: 2,
  };
  const extendedMap: Record<string, number> = {
    m_breathing: 4,
    m_humming: 4,
    m_steady_sa: 8,
    m_alankars: 8,
    m_aakar: 6,
  };
  return MORNING_BASE_STEPS.map((step) => {
    let minutes = step.defaultMinutes;
    if (mode === 'quick_10') minutes = quickMap[step.id] ?? step.defaultMinutes;
    else if (mode === 'extended_30') minutes = extendedMap[step.id] ?? step.defaultMinutes;
    else if (mode === 'custom' && customDurations && Number(customDurations[step.id]) > 0) {
      minutes = Math.max(1, Math.min(45, Math.round(customDurations[step.id])));
    }
    return { ...step, minutes };
  });
}

export function getEveningRiyazSteps(
  mode: RiyazModeKey,
  customDurations?: Record<string, number>
): GuidedRiyazStep[] {
  const quickMap: Record<string, number> = {
    e_warmup: 2,
    e_alankars: 2,
    e_taal: 2,
    e_ornaments: 2,
    e_song: 2,
  };
  const extendedMap: Record<string, number> = {
    e_warmup: 3,
    e_alankars: 7,
    e_taal: 6,
    e_ornaments: 5,
    e_song: 9,
  };
  return EVENING_BASE_STEPS.map((step) => {
    let minutes = step.defaultMinutes;
    if (mode === 'quick_10') minutes = quickMap[step.id] ?? step.defaultMinutes;
    else if (mode === 'extended_30') minutes = extendedMap[step.id] ?? step.defaultMinutes;
    else if (mode === 'custom' && customDurations && Number(customDurations[step.id]) > 0) {
      minutes = Math.max(1, Math.min(45, Math.round(customDurations[step.id])));
    }
    return { ...step, minutes };
  });
}

export function computeTotalPlannedMinutes(steps: { minutes: number }[]): number {
  return steps.reduce((sum, s) => sum + Math.max(1, Math.round(s.minutes)), 0);
}

export function computeCurriculumStats(
  lessonProgress: Record<string, LessonProgressRecord>
): {
  completedCurriculumCount: number;
  totalCurriculumCount: number;
  curriculumPercent: number;
  completedSemiClassicalCount: number;
  totalSemiClassicalCount: number;
  completedTaalCount: number;
  totalTaalCount: number;
  weeklyBreakdown: { week: number; title: string; completed: number; total: number; percent: number }[];
} {
  const weeklyBreakdown = ACADEMY_MODULES.map((mod) => {
    const completed = mod.lessons.filter((l) => lessonProgress[l.id]?.completed).length;
    const total = mod.lessons.length;
    return {
      week: mod.week,
      title: mod.title,
      completed,
      total,
      percent: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  });

  const completedCurriculumCount = ALL_CURRICULUM_LESSONS.filter(
    (l) => lessonProgress[l.id]?.completed
  ).length;
  const totalCurriculumCount = ALL_CURRICULUM_LESSONS.length;
  const completedSemiClassicalCount = SEMI_CLASSICAL_TECHNIQUES.filter(
    (t) => lessonProgress[t.lessonId]?.completed
  ).length;
  const completedTaalCount = TAAL_CATALOG.filter(
    (t) => lessonProgress[t.lessonId]?.completed
  ).length;

  return {
    completedCurriculumCount,
    totalCurriculumCount,
    curriculumPercent:
      totalCurriculumCount > 0
        ? Math.round((completedCurriculumCount / totalCurriculumCount) * 100)
        : 0,
    completedSemiClassicalCount,
    totalSemiClassicalCount: SEMI_CLASSICAL_TECHNIQUES.length,
    completedTaalCount,
    totalTaalCount: TAAL_CATALOG.length,
    weeklyBreakdown,
  };
}

export function getLocalDateStr(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function summarizeDiaryEntries(
  entries: DiaryEntryRecord[],
  referenceDateStr = getLocalDateStr()
): {
  todayCount: number;
  todayMinutes: number;
  weeklyCount: number;
  weeklyMinutes: number;
  weeklyAvgConfidence: number;
  monthlyCount: number;
  monthlyMinutes: number;
  monthlyAvgConfidence: number;
  revisionNeededCount: number;
  dailyBars7d: { dateStr: string; label: string; minutes: number; count: number }[];
} {
  const refMs = new Date(`${referenceDateStr}T12:00:00`).getTime();
  const dayMs = 86400000;

  let todayCount = 0;
  let todayMinutes = 0;
  let weeklyCount = 0;
  let weeklyMinutes = 0;
  let weeklyConfSum = 0;
  let monthlyCount = 0;
  let monthlyMinutes = 0;
  let monthlyConfSum = 0;
  let revisionNeededCount = 0;

  for (const e of entries) {
    if (e.revisionNeeded) revisionNeededCount += 1;
    const eMs = new Date(`${e.dateStr}T12:00:00`).getTime();
    const diffDays = Number.isFinite(eMs) ? Math.floor((refMs - eMs) / dayMs) : 999;

    if (e.dateStr === referenceDateStr) {
      todayCount += 1;
      todayMinutes += e.durationMinutes;
    }
    if (diffDays >= 0 && diffDays < 7) {
      weeklyCount += 1;
      weeklyMinutes += e.durationMinutes;
      weeklyConfSum += e.confidenceRating;
    }
    if (diffDays >= 0 && diffDays < 30) {
      monthlyCount += 1;
      monthlyMinutes += e.durationMinutes;
      monthlyConfSum += e.confidenceRating;
    }
  }

  const dailyBars7d: { dateStr: string; label: string; minutes: number; count: number }[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const dt = new Date(refMs - offset * dayMs);
    const ds = getLocalDateStr(dt);
    const dayMatches = entries.filter((e) => e.dateStr === ds);
    dailyBars7d.push({
      dateStr: ds,
      label: ds.slice(5), // MM-DD
      minutes: dayMatches.reduce((s, e) => s + e.durationMinutes, 0),
      count: dayMatches.length,
    });
  }

  return {
    todayCount,
    todayMinutes,
    weeklyCount,
    weeklyMinutes,
    weeklyAvgConfidence: weeklyCount > 0 ? Math.round((weeklyConfSum / weeklyCount) * 10) / 10 : 0,
    monthlyCount,
    monthlyMinutes,
    monthlyAvgConfidence: monthlyCount > 0 ? Math.round((monthlyConfSum / monthlyCount) * 10) / 10 : 0,
    revisionNeededCount,
    dailyBars7d,
  };
}

function parseCsvList(csv: unknown): string[] {
  if (typeof csv !== 'string' || !csv.trim()) return [];
  return Array.from(
    new Set(
      csv
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
}

function serializeCsvList(list: string[], maxLen = 1000): string {
  const clean = Array.from(new Set(list.map((s) => s.trim()).filter(Boolean)));
  let joined = clean.join(',');
  while (joined.length > maxLen && clean.length > 0) {
    clean.pop();
    joined = clean.join(',');
  }
  return joined;
}

function openAcademyDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(ACADEMY_IDB_NAME, ACADEMY_IDB_VERSION);
      req.onupgradeneeded = () => {
        const idb = req.result;
        if (!idb.objectStoreNames.contains(ACADEMY_IDB_DATA)) {
          idb.createObjectStore(ACADEMY_IDB_DATA);
        }
        if (!idb.objectStoreNames.contains(ACADEMY_IDB_META)) {
          idb.createObjectStore(ACADEMY_IDB_META);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function normalizeAcademyMeta(raw: Partial<AcademySyncMeta> | undefined): AcademySyncMeta {
  if (!raw) return { ...DEFAULT_ACADEMY_META };
  return {
    pendingPrefSync: Boolean(raw.pendingPrefSync),
    pendingLessonIds: Array.isArray(raw.pendingLessonIds) ? raw.pendingLessonIds : [],
    pendingSongIds: Array.isArray(raw.pendingSongIds) ? raw.pendingSongIds : [],
    pendingPlanIds: Array.isArray(raw.pendingPlanIds) ? raw.pendingPlanIds : [],
    syncedPlanIds: Array.isArray(raw.syncedPlanIds) ? raw.syncedPlanIds.slice(-120) : [],
    pendingDiaryIds: Array.isArray(raw.pendingDiaryIds) ? raw.pendingDiaryIds : [],
    deletedDiaryIds: Array.isArray(raw.deletedDiaryIds) ? raw.deletedDiaryIds : [],
    lastSyncedAtMs: Number(raw.lastSyncedAtMs) || 0,
  };
}

export function loadAcademyMetaSync(): AcademySyncMeta {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_ACADEMY_META };
    const raw = localStorage.getItem(ACADEMY_META_LS_KEY);
    if (!raw) return { ...DEFAULT_ACADEMY_META };
    return normalizeAcademyMeta(JSON.parse(raw) as Partial<AcademySyncMeta>);
  } catch {
    return { ...DEFAULT_ACADEMY_META };
  }
}

export async function loadAcademyMeta(): Promise<AcademySyncMeta> {
  const ls = loadAcademyMetaSync();
  const idb = await openAcademyDb();
  if (!idb) return ls;
  return new Promise((resolve) => {
    try {
      const tx = idb.transaction(ACADEMY_IDB_META, 'readonly');
      const req = tx.objectStore(ACADEMY_IDB_META).get('current');
      req.onsuccess = () => {
        const res = req.result as Partial<AcademySyncMeta> | undefined;
        idb.close();
        resolve(res ? normalizeAcademyMeta(res) : ls);
      };
      req.onerror = () => {
        idb.close();
        resolve(ls);
      };
    } catch {
      idb.close();
      resolve(ls);
    }
  });
}

export async function saveAcademyMeta(meta: AcademySyncMeta): Promise<void> {
  const norm = normalizeAcademyMeta(meta);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ACADEMY_META_LS_KEY, JSON.stringify(norm));
    }
  } catch {
    // Ignore localStorage quota issues
  }
  const idb = await openAcademyDb();
  if (!idb) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = idb.transaction(ACADEMY_IDB_META, 'readwrite');
      tx.objectStore(ACADEMY_IDB_META).put(norm, 'current');
      tx.oncomplete = () => {
        idb.close();
        resolve();
      };
      tx.onerror = () => {
        idb.close();
        resolve();
      };
    } catch {
      idb.close();
      resolve();
    }
  });
}

export function loadLocalAcademyStore(): AcademyStore {
  try {
    if (typeof localStorage === 'undefined') return createInitialAcademyStore();
    const raw = localStorage.getItem(ACADEMY_STORE_LS_KEY);
    if (!raw) return createInitialAcademyStore();
    const parsed = JSON.parse(raw) as Partial<AcademyStore>;
    return {
      preferences: { ...DEFAULT_PREFERENCES, ...(parsed.preferences || {}) },
      lessonProgress: parsed.lessonProgress || {},
      songProgress: parsed.songProgress || {},
      riyazPlans: Array.isArray(parsed.riyazPlans) ? parsed.riyazPlans.slice(0, 60) : [],
      diaryEntries: Array.isArray(parsed.diaryEntries) ? parsed.diaryEntries.slice(0, 120) : [],
    };
  } catch {
    return createInitialAcademyStore();
  }
}

export async function loadDurableAcademyStore(): Promise<AcademyStore> {
  const ls = loadLocalAcademyStore();
  const idb = await openAcademyDb();
  if (!idb) return ls;
  return new Promise((resolve) => {
    try {
      const tx = idb.transaction(ACADEMY_IDB_DATA, 'readonly');
      const req = tx.objectStore(ACADEMY_IDB_DATA).get('current');
      req.onsuccess = () => {
        const res = req.result as AcademyStore | undefined;
        idb.close();
        if (!res) {
          resolve(ls);
          return;
        }
        const idbScore =
          Object.keys(res.lessonProgress || {}).length +
          Object.keys(res.songProgress || {}).length +
          (res.diaryEntries?.length || 0);
        const lsScore =
          Object.keys(ls.lessonProgress).length +
          Object.keys(ls.songProgress).length +
          ls.diaryEntries.length;
        if (idbScore > lsScore) {
          saveLocalAcademyStore(res, false);
          resolve(res);
        } else {
          resolve(ls);
        }
      };
      req.onerror = () => {
        idb.close();
        resolve(ls);
      };
    } catch {
      idb.close();
      resolve(ls);
    }
  });
}

export function saveLocalAcademyStore(store: AcademyStore, broadcast = true): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ACADEMY_STORE_LS_KEY, JSON.stringify(store));
    }
  } catch {
    // Ignore localStorage quota issues
  }
  void (async () => {
    const idb = await openAcademyDb();
    if (!idb) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = idb.transaction(ACADEMY_IDB_DATA, 'readwrite');
        tx.objectStore(ACADEMY_IDB_DATA).put(store, 'current');
        tx.oncomplete = () => {
          idb.close();
          resolve();
        };
        tx.onerror = () => {
          idb.close();
          resolve();
        };
      } catch {
        idb.close();
        resolve();
      }
    });
  })();
  if (broadcast) {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel(ACADEMY_BROADCAST_CHANNEL);
        ch.postMessage({ type: 'academy_updated', ts: Date.now() });
        ch.close();
      }
    } catch {
      // Optional
    }
  }
}

export function subscribeToAcademyCrossTab(onUpdate: () => void): () => void {
  let ch: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel(ACADEMY_BROADCAST_CHANNEL);
      ch.onmessage = () => onUpdate();
    }
  } catch {
    ch = null;
  }
  const onStorage = (e: StorageEvent) => {
    if (e.key === ACADEMY_STORE_LS_KEY || e.key === ACADEMY_META_LS_KEY) {
      onUpdate();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }
  return () => {
    if (ch) ch.close();
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
  };
}

export function hasPendingAcademySync(meta: AcademySyncMeta): boolean {
  return (
    meta.pendingPrefSync ||
    meta.pendingLessonIds.length > 0 ||
    meta.pendingSongIds.length > 0 ||
    meta.pendingPlanIds.length > 0 ||
    meta.pendingDiaryIds.length > 0 ||
    meta.deletedDiaryIds.length > 0
  );
}

/**
 * Conflict-safe merge of cloud Academy data with local edits, respecting offline deletions
 * (deletedDiaryIds never resurrect) and preserving higher practice counts & newer edits.
 */
export function mergeAcademyStores(params: {
  cloudPref: LearningPreferencesRecord | null;
  cloudLessons: Record<string, LessonProgressRecord>;
  cloudSongs: Record<string, SongProgressRecord>;
  cloudPlans: RiyazPlanRunRecord[];
  cloudDiary: DiaryEntryRecord[];
  localStore: AcademyStore;
  meta: AcademySyncMeta;
}): AcademyStore {
  const { cloudPref, cloudLessons, cloudSongs, cloudPlans, cloudDiary, localStore, meta } = params;

  const mergedPref = !cloudPref
    ? localStore.preferences
    : meta.pendingPrefSync && localStore.preferences.updatedAtMs >= cloudPref.updatedAtMs
    ? localStore.preferences
    : cloudPref;

  const mergedLessons: Record<string, LessonProgressRecord> = { ...cloudLessons };
  for (const [id, localL] of Object.entries(localStore.lessonProgress)) {
    const cloudL = mergedLessons[id];
    if (!cloudL) {
      mergedLessons[id] = localL;
    } else if (meta.pendingLessonIds.includes(id) || localL.updatedAtMs > cloudL.updatedAtMs) {
      mergedLessons[id] = {
        ...localL,
        completed: cloudL.completed || localL.completed,
        practiceSeconds: Math.max(cloudL.practiceSeconds, localL.practiceSeconds),
      };
    } else {
      mergedLessons[id] = {
        ...cloudL,
        completed: cloudL.completed || localL.completed,
        practiceSeconds: Math.max(cloudL.practiceSeconds, localL.practiceSeconds),
      };
    }
  }

  const mergedSongs: Record<string, SongProgressRecord> = { ...cloudSongs };
  for (const [id, localS] of Object.entries(localStore.songProgress)) {
    const cloudS = mergedSongs[id];
    if (!cloudS) {
      mergedSongs[id] = localS;
    } else if (meta.pendingSongIds.includes(id) || localS.updatedAtMs >= cloudS.updatedAtMs) {
      mergedSongs[id] = {
        ...localS,
        practiceCount: Math.max(cloudS.practiceCount, localS.practiceCount),
      };
    } else {
      mergedSongs[id] = {
        ...cloudS,
        practiceCount: Math.max(cloudS.practiceCount, localS.practiceCount),
      };
    }
  }

  const planById = new Map<string, RiyazPlanRunRecord>();
  for (const p of cloudPlans) planById.set(p.id, p);
  for (const p of localStore.riyazPlans) {
    if (!planById.has(p.id)) planById.set(p.id, p);
  }
  const mergedPlans = Array.from(planById.values())
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso))
    .slice(0, 60);

  const deletedSet = new Set(meta.deletedDiaryIds);
  const diaryById = new Map<string, DiaryEntryRecord>();
  for (const d of cloudDiary) {
    if (!deletedSet.has(d.entryId)) diaryById.set(d.entryId, d);
  }
  for (const d of localStore.diaryEntries) {
    if (deletedSet.has(d.entryId)) continue;
    const existing = diaryById.get(d.entryId);
    if (!existing || meta.pendingDiaryIds.includes(d.entryId) || d.updatedAtMs > existing.updatedAtMs) {
      diaryById.set(d.entryId, d);
    }
  }
  const mergedDiary = Array.from(diaryById.values())
    .sort((a, b) => {
      const cmp = b.dateStr.localeCompare(a.dateStr);
      return cmp !== 0 ? cmp : b.updatedAtIso.localeCompare(a.updatedAtIso);
    })
    .slice(0, 120);

  return {
    preferences: mergedPref,
    lessonProgress: mergedLessons,
    songProgress: mergedSongs,
    riyazPlans: mergedPlans,
    diaryEntries: mergedDiary,
  };
}

function isBrowserOnline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false ? false : true;
}

let academyMutex: Promise<unknown> = Promise.resolve();
function enqueueAcademyTask<T>(task: () => Promise<T>): Promise<T> {
  const next = academyMutex.then(task, task);
  academyMutex = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

/**
 * Ensures parent /users/{uid} document exists so subcollection existsAfter() rules succeed
 * even if the learner interacts with Learning Path / Song Academy / Diary before Voice Calibration.
 */
async function ensureParentUserDocExists(uid: string): Promise<void> {
  const userRef = doc(db, 'users', uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) {
    const localPractitioner = loadLocalStore();
    const cleanProfile = sanitizeProfileForFirestore(
      uid,
      localPractitioner.profile || DEFAULT_PROFILE
    );
    await setDoc(userRef, {
      ...cleanProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}

export async function loadAndSyncAcademyStore(
  uid: string,
  fallbackLocal: AcademyStore,
  onStatusChange?: (status: SyncStatus) => void
): Promise<AcademyStore> {
  return enqueueAcademyTask(async () => {
    await auth.authStateReady();
    const meta = await loadAcademyMeta();

    if (!isBrowserOnline()) {
      onStatusChange?.('offline');
      return fallbackLocal;
    }

    let cloudPref: LearningPreferencesRecord | null = null;
    try {
      const prefSnap = await getDoc(doc(db, 'users', uid, 'learningPreferences', 'current'));
      if (prefSnap.exists()) {
        const d = prefSnap.data();
        let customMorningDurations: Record<string, number> = {};
        let customEveningDurations: Record<string, number> = {};
        try {
          if (d.customMorningJson) customMorningDurations = JSON.parse(String(d.customMorningJson));
        } catch {
          customMorningDurations = {};
        }
        try {
          if (d.customEveningJson) customEveningDurations = JSON.parse(String(d.customEveningJson));
        } catch {
          customEveningDurations = {};
        }
        cloudPref = {
          learnerLevel: String(d.learnerLevel || 'Beginner'),
          primaryGoal: String(d.primaryGoal || 'Bollywood Singing'),
          secondaryFocus: String(d.secondaryFocus || 'Semi-Classical Bollywood'),
          lessonLanguage: String(d.lessonLanguage || 'hi'),
          morningPlanMinutes: Number(d.morningPlanMinutes || 20),
          eveningPlanMinutes: Number(d.eveningPlanMinutes || 25),
          customMorningDurations,
          customEveningDurations,
          activeWeek: Number(d.activeWeek || 1),
          activeSongId: String(d.activeSongId || 'ek-pyaar-ka-nagma'),
          updatedAtMs: d.updatedAt?.toMillis ? d.updatedAt.toMillis() : 0,
        };
      }
    } catch (error) {
      if (isOfflineOrNetworkError(error)) {
        onStatusChange?.('offline');
        return fallbackLocal;
      }
      onStatusChange?.('sync_failed');
      handleFirestoreError(error, OperationType.GET, `users/${uid}/learningPreferences/current`);
    }

    const cloudLessons: Record<string, LessonProgressRecord> = {};
    try {
      const snap = await getDocs(
        query(collection(db, 'users', uid, 'lessonProgress'), where('uid', '==', uid), limit(150))
      );
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        cloudLessons[docSnap.id] = {
          lessonId: String(d.lessonId),
          moduleWeek: Number(d.moduleWeek || 1),
          category: (d.category as LessonProgressRecord['category']) || 'curriculum',
          completed: Boolean(d.completed),
          completedWithoutMic: Boolean(d.completedWithoutMic),
          practiceNotes: String(d.practiceNotes || ''),
          practiceSeconds: Number(d.practiceSeconds || 0),
          updatedAtMs: d.updatedAt?.toMillis ? d.updatedAt.toMillis() : 0,
        };
      });
    } catch (error) {
      if (isOfflineOrNetworkError(error)) {
        onStatusChange?.('offline');
        return fallbackLocal;
      }
      onStatusChange?.('sync_failed');
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/lessonProgress`);
    }

    const cloudSongs: Record<string, SongProgressRecord> = {};
    try {
      const snap = await getDocs(
        query(collection(db, 'users', uid, 'songProgress'), where('uid', '==', uid), limit(100))
      );
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        cloudSongs[docSnap.id] = {
          songId: String(d.songId),
          status: (d.status as SongLearningStatus) || 'not_started',
          completedPhrases: parseCsvList(d.completedPhrasesCsv),
          bookmarkedPhrases: parseCsvList(d.bookmarkedPhrasesCsv),
          difficultPhrases: parseCsvList(d.difficultPhrasesCsv),
          personalNotes: String(d.personalNotes || ''),
          practiceCount: Number(d.practiceCount || 0),
          updatedAtMs: d.updatedAt?.toMillis ? d.updatedAt.toMillis() : 0,
        };
      });
    } catch (error) {
      if (isOfflineOrNetworkError(error)) {
        onStatusChange?.('offline');
        return fallbackLocal;
      }
      onStatusChange?.('sync_failed');
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/songProgress`);
    }

    const cloudPlans: RiyazPlanRunRecord[] = [];
    try {
      const snap = await getDocs(
        query(collection(db, 'users', uid, 'riyazPlans'), where('uid', '==', uid), limit(60))
      );
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const iso = d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString();
        cloudPlans.push({
          id: docSnap.id,
          slot: d.slot === 'evening' ? 'evening' : 'morning',
          modeLabel: String(d.modeLabel || 'Standard'),
          plannedMinutes: Number(d.plannedMinutes || 20),
          actualMinutes: Number(d.actualMinutes || 0),
          completedStepsCount: Number(d.completedStepsCount || 0),
          totalStepsCount: Number(d.totalStepsCount || 5),
          notes: String(d.notes || ''),
          dateStr: String(d.dateStr || getLocalDateStr()),
          createdAtIso: iso,
        });
      });
      cloudPlans.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
    } catch (error) {
      if (isOfflineOrNetworkError(error)) {
        onStatusChange?.('offline');
        return fallbackLocal;
      }
      onStatusChange?.('sync_failed');
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/riyazPlans`);
    }

    const cloudDiary: DiaryEntryRecord[] = [];
    try {
      const snap = await getDocs(
        query(collection(db, 'users', uid, 'diaryEntries'), where('uid', '==', uid), limit(120))
      );
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const createdIso = d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString();
        const updatedIso = d.updatedAt?.toDate ? d.updatedAt.toDate().toISOString() : createdIso;
        cloudDiary.push({
          entryId: String(d.entryId || docSnap.id),
          dateStr: String(d.dateStr || getLocalDateStr()),
          slot: (d.slot as DiaryEntryRecord['slot']) || 'flexible',
          exercisesText: String(d.exercisesText || ''),
          durationMinutes: Number(d.durationMinutes || 0),
          songId: String(d.songId || ''),
          songTitle: String(d.songTitle || ''),
          songPhrase: String(d.songPhrase || ''),
          difficulty: (d.difficulty as DiaryDifficulty) || 'moderate',
          confidenceRating: Number(d.confidenceRating || 3),
          personalNotes: String(d.personalNotes || ''),
          nextTarget: String(d.nextTarget || ''),
          revisionNeeded: Boolean(d.revisionNeeded),
          createdAtIso: createdIso,
          updatedAtIso: updatedIso,
          updatedAtMs: d.updatedAt?.toMillis ? d.updatedAt.toMillis() : 0,
        });
      });
    } catch (error) {
      if (isOfflineOrNetworkError(error)) {
        onStatusChange?.('offline');
        return fallbackLocal;
      }
      onStatusChange?.('sync_failed');
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/diaryEntries`);
    }

    const merged = mergeAcademyStores({
      cloudPref,
      cloudLessons,
      cloudSongs,
      cloudPlans,
      cloudDiary,
      localStore: fallbackLocal,
      meta,
    });
    saveLocalAcademyStore(merged, false);

    if (!cloudPref || hasPendingAcademySync(meta)) {
      return flushAcademyStoreInternal(uid, merged, onStatusChange);
    }

    onStatusChange?.(isBrowserOnline() ? 'synced' : 'offline');
    return merged;
  });
}

async function flushAcademyStoreInternal(
  uid: string,
  store: AcademyStore,
  onStatusChange?: (status: SyncStatus) => void
): Promise<AcademyStore> {
  if (!uid || !isBrowserOnline()) {
    onStatusChange?.('offline');
    return store;
  }

  onStatusChange?.('syncing');
  const meta = await loadAcademyMeta();

  try {
    await ensureParentUserDocExists(uid);

    // 1. Learning preferences
    const prefRef = doc(db, 'users', uid, 'learningPreferences', 'current');
    const prefSnap = await getDoc(prefRef);
    if (meta.pendingPrefSync || !prefSnap.exists()) {
      const p = store.preferences;
      const customMorningJson = JSON.stringify(p.customMorningDurations || {}).slice(0, 1000);
      const customEveningJson = JSON.stringify(p.customEveningDurations || {}).slice(0, 1000);
      await setDoc(
        prefRef,
        {
          uid,
          learnerLevel: (p.learnerLevel || 'Beginner').slice(0, 32),
          primaryGoal: (p.primaryGoal || 'Bollywood Singing').slice(0, 64),
          secondaryFocus: (p.secondaryFocus || 'Semi-Classical Bollywood').slice(0, 64),
          lessonLanguage: (p.lessonLanguage || 'hi').slice(0, 16),
          morningPlanMinutes: Math.max(1, Math.min(180, Math.round(p.morningPlanMinutes) || 20)),
          eveningPlanMinutes: Math.max(1, Math.min(180, Math.round(p.eveningPlanMinutes) || 25)),
          customMorningJson,
          customEveningJson,
          activeWeek: Math.max(1, Math.min(12, Math.round(p.activeWeek) || 1)),
          activeSongId: (p.activeSongId || '').slice(0, 64),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    // 2. Lesson progress
    for (const rawId of meta.pendingLessonIds) {
      const lesson = store.lessonProgress[rawId];
      if (!lesson) continue;
      const safeId = sanitizeId(lesson.lessonId, 64);
      const ref = doc(db, 'users', uid, 'lessonProgress', safeId);
      await setDoc(
        ref,
        {
          uid,
          lessonId: safeId,
          moduleWeek: Math.max(1, Math.min(12, Math.round(lesson.moduleWeek) || 1)),
          category: lesson.category,
          completed: Boolean(lesson.completed),
          completedWithoutMic: Boolean(lesson.completedWithoutMic),
          practiceNotes: (lesson.practiceNotes || '').slice(0, 2000),
          practiceSeconds: Math.max(0, Math.min(1000000, Math.round(lesson.practiceSeconds) || 0)),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    // 3. Song progress
    for (const rawSongId of meta.pendingSongIds) {
      const sp = store.songProgress[rawSongId];
      if (!sp) continue;
      const safeId = sanitizeId(sp.songId, 64);
      const ref = doc(db, 'users', uid, 'songProgress', safeId);
      await setDoc(
        ref,
        {
          uid,
          songId: safeId,
          status: sp.status,
          completedPhrasesCsv: serializeCsvList(sp.completedPhrases, 1000),
          bookmarkedPhrasesCsv: serializeCsvList(sp.bookmarkedPhrases, 1000),
          difficultPhrasesCsv: serializeCsvList(sp.difficultPhrases, 1000),
          personalNotes: (sp.personalNotes || '').slice(0, 3000),
          practiceCount: Math.max(0, Math.min(100000, Math.round(sp.practiceCount) || 0)),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    // 4. Append-only Riyaz plan runs (idempotent check)
    const syncedSet = new Set(meta.syncedPlanIds);
    const newlySyncedPlans: string[] = [];
    for (const planId of meta.pendingPlanIds) {
      if (syncedSet.has(planId)) continue;
      const run = store.riyazPlans.find((r) => r.id === planId);
      if (!run) continue;
      const safeId = sanitizeId(run.id, 128);
      const ref = doc(db, 'users', uid, 'riyazPlans', safeId);
      const existing = await getDoc(ref);
      if (!existing.exists()) {
        await setDoc(ref, {
          uid,
          slot: run.slot,
          modeLabel: (run.modeLabel || 'Standard').slice(0, 40),
          plannedMinutes: Math.max(1, Math.min(240, Math.round(run.plannedMinutes) || 20)),
          actualMinutes: Math.max(0, Math.min(360, Math.round(run.actualMinutes) || 0)),
          completedStepsCount: Math.max(0, Math.min(20, Math.round(run.completedStepsCount) || 0)),
          totalStepsCount: Math.max(1, Math.min(20, Math.round(run.totalStepsCount) || 5)),
          notes: (run.notes || '').slice(0, 2000),
          dateStr: (run.dateStr || getLocalDateStr()).slice(0, 20),
          createdAt: serverTimestamp(),
        });
      }
      newlySyncedPlans.push(planId);
    }

    // 5. Diary deletes first, then creates/updates
    const flushedDeletes: string[] = [];
    for (const delId of meta.deletedDiaryIds) {
      const safeId = sanitizeId(delId, 128);
      await deleteDoc(doc(db, 'users', uid, 'diaryEntries', safeId));
      flushedDeletes.push(delId);
    }

    const flushedDiaries: string[] = [];
    for (const entryId of meta.pendingDiaryIds) {
      if (meta.deletedDiaryIds.includes(entryId)) continue;
      const entry = store.diaryEntries.find((e) => e.entryId === entryId);
      if (!entry) continue;
      const safeId = sanitizeId(entry.entryId, 128);
      const ref = doc(db, 'users', uid, 'diaryEntries', safeId);
      const existing = await getDoc(ref);
      const commonFields = {
        dateStr: (entry.dateStr || getLocalDateStr()).slice(0, 20),
        slot: entry.slot,
        exercisesText: (entry.exercisesText || '').slice(0, 500),
        durationMinutes: Math.max(0, Math.min(360, Math.round(entry.durationMinutes) || 0)),
        songId: (entry.songId || '').slice(0, 64),
        songTitle: (entry.songTitle || '').slice(0, 140),
        songPhrase: (entry.songPhrase || '').slice(0, 200),
        difficulty: entry.difficulty,
        confidenceRating: Math.max(1, Math.min(5, Math.round(entry.confidenceRating) || 3)),
        personalNotes: (entry.personalNotes || '').slice(0, 3000),
        nextTarget: (entry.nextTarget || '').slice(0, 500),
        revisionNeeded: Boolean(entry.revisionNeeded),
        updatedAt: serverTimestamp(),
      };
      if (existing.exists()) {
        await setDoc(ref, commonFields, { merge: true });
      } else {
        await setDoc(ref, {
          uid,
          entryId: safeId,
          ...commonFields,
          createdAt: serverTimestamp(),
        });
      }
      flushedDiaries.push(entryId);
    }

    await waitForPendingWrites(db);

    const latestMeta = await loadAcademyMeta();
    await saveAcademyMeta({
      pendingPrefSync: false,
      pendingLessonIds: latestMeta.pendingLessonIds.filter(
        (id) => !meta.pendingLessonIds.includes(id)
      ),
      pendingSongIds: latestMeta.pendingSongIds.filter((id) => !meta.pendingSongIds.includes(id)),
      pendingPlanIds: latestMeta.pendingPlanIds.filter((id) => !newlySyncedPlans.includes(id)),
      syncedPlanIds: [...latestMeta.syncedPlanIds, ...newlySyncedPlans].slice(-120),
      pendingDiaryIds: latestMeta.pendingDiaryIds.filter((id) => !flushedDiaries.includes(id)),
      deletedDiaryIds: latestMeta.deletedDiaryIds.filter((id) => !flushedDeletes.includes(id)),
      lastSyncedAtMs: Date.now(),
    });

    onStatusChange?.('synced');
    return store;
  } catch (error) {
    if (isOfflineOrNetworkError(error)) {
      onStatusChange?.('offline');
      return store;
    }
    console.error('Academy Firestore sync failed:', error);
    onStatusChange?.('sync_failed');
    return store;
  }
}

export async function syncPendingAcademyChanges(
  store: AcademyStore,
  onStatusChange?: (status: SyncStatus) => void
): Promise<AcademyStore> {
  if (!isBrowserOnline()) {
    onStatusChange?.('offline');
    return store;
  }
  let user = auth.currentUser;
  if (!user) {
    user = await ensureAnonymousAuth(true);
  }
  if (!user) {
    const authErr = getLastAuthError();
    onStatusChange?.(isAuthConfigDisabledError(authErr) ? 'sync_failed' : 'offline');
    return store;
  }
  const meta = await loadAcademyMeta();
  if (!hasPendingAcademySync(meta)) return store;
  return enqueueAcademyTask(() => flushAcademyStoreInternal(user!.uid, store, onStatusChange));
}

function triggerBackgroundAcademyFlush(
  store: AcademyStore,
  onStatusChange?: (status: SyncStatus) => void
): void {
  void (async () => {
    await auth.authStateReady();
    const uid = auth.currentUser?.uid;
    if (!isBrowserOnline() || !uid) {
      onStatusChange?.('offline');
      return;
    }
    await enqueueAcademyTask(() => flushAcademyStoreInternal(uid, store, onStatusChange));
  })();
}

export async function updateAcademyPreferences(
  store: AcademyStore,
  patch: Partial<LearningPreferencesRecord>,
  onStatusChange?: (status: SyncStatus) => void
): Promise<AcademyStore> {
  const nextStore: AcademyStore = {
    ...store,
    preferences: {
      ...store.preferences,
      ...patch,
      updatedAtMs: Date.now(),
    },
  };
  saveLocalAcademyStore(nextStore, true);
  const meta = await loadAcademyMeta();
  await saveAcademyMeta({ ...meta, pendingPrefSync: true });
  triggerBackgroundAcademyFlush(nextStore, onStatusChange);
  return nextStore;
}

export async function saveLessonProgress(
  store: AcademyStore,
  input: {
    lessonId: string;
    moduleWeek: number;
    category: 'curriculum' | 'semi_classical' | 'taal';
    completed?: boolean;
    completedWithoutMic?: boolean;
    practiceNotes?: string;
    addedSeconds?: number;
  },
  onStatusChange?: (status: SyncStatus) => void
): Promise<AcademyStore> {
  const safeId = sanitizeId(input.lessonId, 64);
  const prev = store.lessonProgress[safeId];
  const nextRec: LessonProgressRecord = {
    lessonId: safeId,
    moduleWeek: input.moduleWeek,
    category: input.category,
    completed: input.completed !== undefined ? input.completed : Boolean(prev?.completed),
    completedWithoutMic:
      input.completedWithoutMic !== undefined
        ? input.completedWithoutMic
        : prev?.completedWithoutMic ?? true,
    practiceNotes:
      input.practiceNotes !== undefined ? input.practiceNotes : prev?.practiceNotes ?? '',
    practiceSeconds: (prev?.practiceSeconds ?? 0) + Math.max(0, Math.round(input.addedSeconds ?? 0)),
    updatedAtMs: Date.now(),
  };

  const nextStore: AcademyStore = {
    ...store,
    lessonProgress: {
      ...store.lessonProgress,
      [safeId]: nextRec,
    },
  };
  saveLocalAcademyStore(nextStore, true);
  const meta = await loadAcademyMeta();
  await saveAcademyMeta({
    ...meta,
    pendingLessonIds: Array.from(new Set([...meta.pendingLessonIds, safeId])),
  });
  triggerBackgroundAcademyFlush(nextStore, onStatusChange);
  return nextStore;
}

export async function saveSongProgressUpdate(
  store: AcademyStore,
  songId: string,
  updater: (prev: SongProgressRecord) => SongProgressRecord,
  onStatusChange?: (status: SyncStatus) => void
): Promise<AcademyStore> {
  const safeId = sanitizeId(songId, 64);
  const prev: SongProgressRecord = store.songProgress[safeId] || {
    songId: safeId,
    status: 'not_started',
    completedPhrases: [],
    bookmarkedPhrases: [],
    difficultPhrases: [],
    personalNotes: '',
    practiceCount: 0,
    updatedAtMs: 0,
  };
  const updated = {
    ...updater(prev),
    songId: safeId,
    updatedAtMs: Date.now(),
  };
  const nextStore: AcademyStore = {
    ...store,
    songProgress: {
      ...store.songProgress,
      [safeId]: updated,
    },
  };
  saveLocalAcademyStore(nextStore, true);
  const meta = await loadAcademyMeta();
  await saveAcademyMeta({
    ...meta,
    pendingSongIds: Array.from(new Set([...meta.pendingSongIds, safeId])),
  });
  triggerBackgroundAcademyFlush(nextStore, onStatusChange);
  return nextStore;
}

export async function recordRiyazPlanRun(
  store: AcademyStore,
  input: Omit<RiyazPlanRunRecord, 'id' | 'createdAtIso'>,
  onStatusChange?: (status: SyncStatus) => void
): Promise<AcademyStore> {
  const id = `plan_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
  const newRun: RiyazPlanRunRecord = {
    ...input,
    id,
    createdAtIso: new Date().toISOString(),
  };
  const nextStore: AcademyStore = {
    ...store,
    riyazPlans: [newRun, ...store.riyazPlans].slice(0, 60),
  };
  saveLocalAcademyStore(nextStore, true);
  const meta = await loadAcademyMeta();
  await saveAcademyMeta({
    ...meta,
    pendingPlanIds: Array.from(new Set([...meta.pendingPlanIds, id])),
  });
  triggerBackgroundAcademyFlush(nextStore, onStatusChange);
  return nextStore;
}

export async function saveDiaryEntry(
  store: AcademyStore,
  input: Omit<DiaryEntryRecord, 'entryId' | 'createdAtIso' | 'updatedAtIso' | 'updatedAtMs'> & {
    entryId?: string;
  },
  onStatusChange?: (status: SyncStatus) => void
): Promise<AcademyStore> {
  const nowIso = new Date().toISOString();
  const entryId = sanitizeId(
    input.entryId || `diary_${Date.now()}_${Math.floor(Math.random() * 100000)}`,
    128
  );
  const existing = store.diaryEntries.find((e) => e.entryId === entryId);
  const record: DiaryEntryRecord = {
    ...input,
    entryId,
    createdAtIso: existing?.createdAtIso || nowIso,
    updatedAtIso: nowIso,
    updatedAtMs: Date.now(),
  };
  const filtered = store.diaryEntries.filter((e) => e.entryId !== entryId);
  const nextDiary = [record, ...filtered].sort((a, b) => {
    const cmp = b.dateStr.localeCompare(a.dateStr);
    return cmp !== 0 ? cmp : b.updatedAtIso.localeCompare(a.updatedAtIso);
  });
  const nextStore: AcademyStore = {
    ...store,
    diaryEntries: nextDiary.slice(0, 120),
  };
  saveLocalAcademyStore(nextStore, true);
  const meta = await loadAcademyMeta();
  await saveAcademyMeta({
    ...meta,
    pendingDiaryIds: Array.from(new Set([...meta.pendingDiaryIds, entryId])),
    deletedDiaryIds: meta.deletedDiaryIds.filter((id) => id !== entryId),
  });
  triggerBackgroundAcademyFlush(nextStore, onStatusChange);
  return nextStore;
}

export async function deleteDiaryEntry(
  store: AcademyStore,
  entryId: string,
  onStatusChange?: (status: SyncStatus) => void
): Promise<AcademyStore> {
  const safeId = sanitizeId(entryId, 128);
  const nextStore: AcademyStore = {
    ...store,
    diaryEntries: store.diaryEntries.filter((e) => e.entryId !== safeId),
  };
  saveLocalAcademyStore(nextStore, true);
  const meta = await loadAcademyMeta();
  await saveAcademyMeta({
    ...meta,
    pendingDiaryIds: meta.pendingDiaryIds.filter((id) => id !== safeId),
    deletedDiaryIds: Array.from(new Set([...meta.deletedDiaryIds, safeId])),
  });
  triggerBackgroundAcademyFlush(nextStore, onStatusChange);
  return nextStore;
}
