import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  waitForPendingWrites,
  where,
} from 'firebase/firestore';
import { RIYAZ_CHALLENGES, RiyazChallenge } from '../curriculum/riyazCurriculum';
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
  DEFAULT_SYNC_META,
  SyncMetadata,
  broadcastStoreUpdated,
  hasPendingSync,
  loadStoreFromIndexedDb,
  loadSyncMeta,
  loadSyncMetaSync,
  saveStoreToIndexedDb,
  saveSyncMeta,
} from './offlineSyncStore';

export type SyncStatus = 'synced' | 'syncing' | 'offline' | 'sync_failed';

export interface PractitionerProfile {
  displayName: string;
  recommendedSaHz: number;
  recommendedSaNote: string;
  vocalRegister: string;
  speechFundamentalHz: number;
  singingRangeMinHz: number;
  singingRangeMaxHz: number;
  onboardingComplete: boolean;
  currentLevel: number;
  currentRagaId: string;
  practiceStreak: number;
  lastPracticeDate: string;
  totalPracticeSeconds: number;
}

export interface ChallengeProgressRecord {
  challengeId: string;
  level: number;
  bestAccuracy: number;
  bestStability: number;
  attempts: number;
  completed: boolean;
}

export interface SwarMetricRecord {
  swarId: string;
  attempts: number;
  bestAccuracy: number;
  avgAccuracy: number;
  avgStability: number;
}

export interface PracticeSessionRecord {
  id: string;
  challengeId: string;
  challengeTitle: string;
  level: number;
  ragaId: string;
  durationSeconds: number;
  accuracyScore: number;
  stabilityScore: number;
  centsBias: number;
  passed: boolean;
  timestampIso: string;
}

export interface PractitionerStore {
  profile: PractitionerProfile;
  challengeProgress: Record<string, ChallengeProgressRecord>;
  swarMetrics: Record<string, SwarMetricRecord>;
  recentSessions: PracticeSessionRecord[];
}

const LOCAL_STORAGE_KEY = 'svarasadhana_practitioner_v1';
export const TAB_INSTANCE_ID = `tab_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

export const DEFAULT_PROFILE: PractitionerProfile = {
  displayName: 'Vocalist',
  recommendedSaHz: 130.81,
  recommendedSaNote: 'C3',
  vocalRegister: 'Madhya Baritone',
  speechFundamentalHz: 0,
  singingRangeMinHz: 0,
  singingRangeMaxHz: 0,
  onboardingComplete: false,
  currentLevel: 1,
  currentRagaId: 'bilawal',
  practiceStreak: 0,
  lastPracticeDate: '',
  totalPracticeSeconds: 0,
};

export function createInitialStore(): PractitionerStore {
  return {
    profile: { ...DEFAULT_PROFILE },
    challengeProgress: {},
    swarMetrics: {},
    recentSessions: [],
  };
}

export function loadLocalStore(): PractitionerStore {
  try {
    if (typeof localStorage === 'undefined') return createInitialStore();
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return createInitialStore();
    const parsed = JSON.parse(raw) as Partial<PractitionerStore>;
    return {
      profile: { ...DEFAULT_PROFILE, ...(parsed.profile || {}) },
      challengeProgress: parsed.challengeProgress || {},
      swarMetrics: parsed.swarMetrics || {},
      recentSessions: Array.isArray(parsed.recentSessions) ? parsed.recentSessions.slice(0, 30) : [],
    };
  } catch {
    return createInitialStore();
  }
}

export async function loadDurableLocalStore(): Promise<PractitionerStore> {
  const lsStore = loadLocalStore();
  const idbStore = await loadStoreFromIndexedDb<PractitionerStore>();
  if (!idbStore) return lsStore;
  // Combine safely so neither localStorage nor IndexedDB misses progress
  if (
    idbStore.profile.totalPracticeSeconds > lsStore.profile.totalPracticeSeconds ||
    (idbStore.profile.onboardingComplete && !lsStore.profile.onboardingComplete)
  ) {
    saveLocalStore(idbStore, false);
    return idbStore;
  }
  return lsStore;
}

export function saveLocalStore(store: PractitionerStore, broadcast = true): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(store));
    }
  } catch {
    // Ignore localStorage quota issues
  }
  void saveStoreToIndexedDb(store);
  if (broadcast) {
    broadcastStoreUpdated(TAB_INSTANCE_ID);
  }
}

export function computeUnlockedLevel(
  progressMap: Record<string, ChallengeProgressRecord>,
  currentStoredLevel: number
): number {
  const countCompletedInLevel = (lvl: number) =>
    RIYAZ_CHALLENGES.filter((c) => c.level === lvl && progressMap[c.id]?.completed).length;

  let unlocked = 1;
  if (countCompletedInLevel(1) >= 4) unlocked = 2;
  if (unlocked === 2 && countCompletedInLevel(2) >= 3) unlocked = 3;
  if (unlocked === 3 && countCompletedInLevel(3) >= 3) unlocked = 4;
  if (unlocked === 4 && countCompletedInLevel(4) >= 3) unlocked = 5;
  if (unlocked === 5 && countCompletedInLevel(5) >= 3) unlocked = 6;
  if (unlocked === 6 && countCompletedInLevel(6) >= 2) unlocked = 7;

  return Math.max(unlocked, Math.min(7, currentStoredLevel));
}

function getTodayDateString(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getYesterdayDateString(): string {
  const d = new Date(Date.now() - 86400000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function sanitizeId(raw: string, maxLen = 64): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : 'default';
}

export function sanitizeProfileForFirestore(uid: string, profile: PractitionerProfile) {
  return {
    uid: sanitizeId(uid, 128),
    displayName: (profile.displayName || 'Vocalist').trim().slice(0, 100) || 'Vocalist',
    recommendedSaHz: Math.max(60, Math.min(600, Number(profile.recommendedSaHz) || 130.81)),
    recommendedSaNote: (profile.recommendedSaNote || 'C3').slice(0, 16),
    vocalRegister: (profile.vocalRegister || 'Madhya').slice(0, 64),
    speechFundamentalHz: Math.max(0, Math.min(600, Number(profile.speechFundamentalHz) || 0)),
    singingRangeMinHz: Math.max(0, Math.min(600, Number(profile.singingRangeMinHz) || 0)),
    singingRangeMaxHz: Math.max(0, Math.min(1200, Number(profile.singingRangeMaxHz) || 0)),
    onboardingComplete: Boolean(profile.onboardingComplete),
    currentLevel: Math.max(1, Math.min(7, Math.round(profile.currentLevel) || 1)),
    currentRagaId: sanitizeId(profile.currentRagaId || 'bilawal', 48),
    practiceStreak: Math.max(0, Math.min(10000, Math.round(profile.practiceStreak) || 0)),
    lastPracticeDate: (profile.lastPracticeDate || '').slice(0, 20),
    totalPracticeSeconds: Math.max(0, Math.min(100000000, Math.round(profile.totalPracticeSeconds) || 0)),
  };
}

/**
 * Pure conflict-resolution helper merging cloud data with local offline edits.
 * Uses baseCloudUpdatedAtMs to resist device clock skew while preventing stale
 * local records from overwriting newer cloud state.
 */
export function mergeCloudAndLocalStores(params: {
  cloudProfile: PractitionerProfile | null;
  cloudUpdatedAtMs: number;
  cloudProgress: Record<string, ChallengeProgressRecord>;
  cloudSwars: Record<string, SwarMetricRecord>;
  cloudSessions: PracticeSessionRecord[];
  localStore: PractitionerStore;
  syncMeta: SyncMetadata;
}): PractitionerStore {
  const {
    cloudProfile,
    cloudUpdatedAtMs,
    cloudProgress,
    cloudSwars,
    cloudSessions,
    localStore,
    syncMeta,
  } = params;

  // 1. Merge challengeProgress monotonically
  const mergedProgress: Record<string, ChallengeProgressRecord> = { ...cloudProgress };
  for (const [id, localRec] of Object.entries(localStore.challengeProgress)) {
    const cloudRec = mergedProgress[id];
    const pendingDelta = syncMeta.pendingChallengeDeltas[id]?.unsyncedAttempts ?? 0;
    if (!cloudRec) {
      mergedProgress[id] = localRec;
    } else {
      mergedProgress[id] = {
        challengeId: id,
        level: Math.max(cloudRec.level, localRec.level),
        bestAccuracy: Math.max(cloudRec.bestAccuracy, localRec.bestAccuracy),
        bestStability: Math.max(cloudRec.bestStability, localRec.bestStability),
        attempts: Math.max(cloudRec.attempts + pendingDelta, localRec.attempts),
        completed: cloudRec.completed || localRec.completed,
      };
    }
  }

  // 2. Merge swarMetrics accurately using pending deltas
  const mergedSwars: Record<string, SwarMetricRecord> = { ...cloudSwars };
  for (const [id, localSwar] of Object.entries(localStore.swarMetrics)) {
    const cloudSwar = mergedSwars[id];
    const delta = syncMeta.pendingSwarDeltas[id];
    if (!cloudSwar) {
      mergedSwars[id] = localSwar;
    } else if (delta && delta.count > 0) {
      const totalAttempts = cloudSwar.attempts + delta.count;
      mergedSwars[id] = {
        swarId: id,
        attempts: totalAttempts,
        bestAccuracy: Math.max(cloudSwar.bestAccuracy, delta.maxAccuracy, localSwar.bestAccuracy),
        avgAccuracy: Math.round(
          (cloudSwar.avgAccuracy * cloudSwar.attempts + delta.sumAccuracy) / totalAttempts
        ),
        avgStability: Math.round(
          (cloudSwar.avgStability * cloudSwar.attempts + delta.sumStability) / totalAttempts
        ),
      };
    }
  }

  // 3. Merge recentSessions by unique session ID (deduplicated)
  const sessionById = new Map<string, PracticeSessionRecord>();
  for (const s of cloudSessions) sessionById.set(s.id, s);
  for (const s of localStore.recentSessions) {
    if (!sessionById.has(s.id)) sessionById.set(s.id, s);
  }
  const mergedSessions = Array.from(sessionById.values())
    .sort((a, b) => b.timestampIso.localeCompare(a.timestampIso))
    .slice(0, 20);

  // 4. Merge profile respecting cloud timestamps and baseCloudUpdatedAtMs
  let mergedProfile: PractitionerProfile;
  if (!cloudProfile) {
    mergedProfile = {
      ...localStore.profile,
      currentLevel: computeUnlockedLevel(mergedProgress, localStore.profile.currentLevel),
    };
  } else {
    const cloudChangedSinceLastSync = cloudUpdatedAtMs > syncMeta.baseCloudUpdatedAtMs;
    const localHasWinningProfileEdit =
      syncMeta.pendingProfileSync &&
      (!cloudChangedSinceLastSync || syncMeta.localUpdatedAtMs > cloudUpdatedAtMs);

    const baseProfile = localHasWinningProfileEdit ? localStore.profile : cloudProfile;

    const totalPracticeSeconds = Math.max(
      cloudProfile.totalPracticeSeconds + syncMeta.unsyncedPracticeSeconds,
      localStore.profile.totalPracticeSeconds
    );

    let lastPracticeDate = cloudProfile.lastPracticeDate;
    let practiceStreak = cloudProfile.practiceStreak;
    if (localStore.profile.lastPracticeDate > cloudProfile.lastPracticeDate) {
      lastPracticeDate = localStore.profile.lastPracticeDate;
      practiceStreak = localStore.profile.practiceStreak;
    } else if (localStore.profile.lastPracticeDate === cloudProfile.lastPracticeDate) {
      practiceStreak = Math.max(cloudProfile.practiceStreak, localStore.profile.practiceStreak);
    }

    mergedProfile = {
      ...baseProfile,
      onboardingComplete: cloudProfile.onboardingComplete || localStore.profile.onboardingComplete,
      currentLevel: computeUnlockedLevel(
        mergedProgress,
        Math.max(cloudProfile.currentLevel, localStore.profile.currentLevel)
      ),
      practiceStreak,
      lastPracticeDate,
      totalPracticeSeconds,
    };
  }

  return {
    profile: mergedProfile,
    challengeProgress: mergedProgress,
    swarMetrics: mergedSwars,
    recentSessions: mergedSessions,
  };
}

function isBrowserOnline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false ? false : true;
}

// Single-flight mutex serializing concurrent sync operations inside a tab
let syncMutex: Promise<unknown> = Promise.resolve();

function enqueueSyncTask<T>(task: () => Promise<T>): Promise<T> {
  const next = syncMutex.then(task, task);
  syncMutex = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

/**
 * Loads cloud state for an authenticated anonymous user, merges with local/offline
 * state without overwriting newer cloud data, and flushes any pending local changes.
 */
export async function loadAndSyncFirestoreStore(
  uid: string,
  fallbackLocal: PractitionerStore,
  onStatusChange?: (status: SyncStatus) => void
): Promise<PractitionerStore> {
  return enqueueSyncTask(async () => {
    await auth.authStateReady();
    const syncMeta = await loadSyncMeta();

    if (!isBrowserOnline()) {
      onStatusChange?.('offline');
      return fallbackLocal;
    }

    onStatusChange?.('syncing');

    const userDocPath = `users/${uid}`;
    let cloudProfile: PractitionerProfile | null = null;
    let cloudUpdatedAtMs = 0;
    let userDocExists = false;

    try {
      const userRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        userDocExists = true;
        const d = userSnap.data();
        cloudUpdatedAtMs = d.updatedAt?.toMillis ? d.updatedAt.toMillis() : 0;
        cloudProfile = {
          displayName: String(d.displayName || 'Vocalist'),
          recommendedSaHz: Number(d.recommendedSaHz || 130.81),
          recommendedSaNote: String(d.recommendedSaNote || 'C3'),
          vocalRegister: String(d.vocalRegister || 'Madhya Baritone'),
          speechFundamentalHz: Number(d.speechFundamentalHz || 0),
          singingRangeMinHz: Number(d.singingRangeMinHz || 0),
          singingRangeMaxHz: Number(d.singingRangeMaxHz || 0),
          onboardingComplete: Boolean(d.onboardingComplete),
          currentLevel: Number(d.currentLevel || 1),
          currentRagaId: String(d.currentRagaId || 'bilawal'),
          practiceStreak: Number(d.practiceStreak || 0),
          lastPracticeDate: String(d.lastPracticeDate || ''),
          totalPracticeSeconds: Number(d.totalPracticeSeconds || 0),
        };
      }
    } catch (error) {
      if (isOfflineOrNetworkError(error)) {
        onStatusChange?.('offline');
        return fallbackLocal;
      }
      onStatusChange?.('sync_failed');
      handleFirestoreError(error, OperationType.GET, userDocPath);
    }

    const cloudProgress: Record<string, ChallengeProgressRecord> = {};
    const cpPath = `users/${uid}/challengeProgress`;
    try {
      const q = query(
        collection(db, 'users', uid, 'challengeProgress'),
        where('uid', '==', uid),
        limit(100)
      );
      const snap = await getDocs(q);
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        cloudProgress[docSnap.id] = {
          challengeId: String(d.challengeId),
          level: Number(d.level),
          bestAccuracy: Number(d.bestAccuracy),
          bestStability: Number(d.bestStability),
          attempts: Number(d.attempts),
          completed: Boolean(d.completed),
        };
      });
    } catch (error) {
      if (isOfflineOrNetworkError(error)) {
        onStatusChange?.('offline');
        return fallbackLocal;
      }
      onStatusChange?.('sync_failed');
      handleFirestoreError(error, OperationType.LIST, cpPath);
    }

    const cloudSwars: Record<string, SwarMetricRecord> = {};
    const swPath = `users/${uid}/swarMetrics`;
    try {
      const q = query(
        collection(db, 'users', uid, 'swarMetrics'),
        where('uid', '==', uid),
        limit(24)
      );
      const snap = await getDocs(q);
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        cloudSwars[docSnap.id] = {
          swarId: String(d.swarId),
          attempts: Number(d.attempts),
          bestAccuracy: Number(d.bestAccuracy),
          avgAccuracy: Number(d.avgAccuracy),
          avgStability: Number(d.avgStability),
        };
      });
    } catch (error) {
      if (isOfflineOrNetworkError(error)) {
        onStatusChange?.('offline');
        return fallbackLocal;
      }
      onStatusChange?.('sync_failed');
      handleFirestoreError(error, OperationType.LIST, swPath);
    }

    const cloudSessions: PracticeSessionRecord[] = [];
    const sessPath = `users/${uid}/sessions`;
    try {
      const q = query(
        collection(db, 'users', uid, 'sessions'),
        where('uid', '==', uid),
        limit(50)
      );
      const snap = await getDocs(q);
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const ts = d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString();
        cloudSessions.push({
          id: docSnap.id,
          challengeId: String(d.challengeId),
          challengeTitle: String(d.challengeTitle),
          level: Number(d.level),
          ragaId: String(d.ragaId),
          durationSeconds: Number(d.durationSeconds),
          accuracyScore: Number(d.accuracyScore),
          stabilityScore: Number(d.stabilityScore),
          centsBias: Number(d.centsBias),
          passed: Boolean(d.passed),
          timestampIso: ts,
        });
      });
      cloudSessions.sort((a, b) => b.timestampIso.localeCompare(a.timestampIso));
    } catch (error) {
      if (isOfflineOrNetworkError(error)) {
        onStatusChange?.('offline');
        return fallbackLocal;
      }
      onStatusChange?.('sync_failed');
      handleFirestoreError(error, OperationType.LIST, sessPath);
    }

    const merged = mergeCloudAndLocalStores({
      cloudProfile,
      cloudUpdatedAtMs,
      cloudProgress,
      cloudSwars,
      cloudSessions,
      localStore: fallbackLocal,
      syncMeta,
    });

    saveLocalStore(merged, false);

    if (!userDocExists || hasPendingSync(syncMeta)) {
      const flushed = await flushStoreToFirestoreInternal(uid, merged, onStatusChange);
      return flushed;
    }

    await saveSyncMeta({
      ...syncMeta,
      baseCloudUpdatedAtMs: Math.max(syncMeta.baseCloudUpdatedAtMs, cloudUpdatedAtMs),
      lastSyncedAtMs: Date.now(),
    });
    onStatusChange?.(isBrowserOnline() ? 'synced' : 'offline');
    return merged;
  });
}

/**
 * Transactional, idempotent cloud flush. Reads latest server documents inside a Firestore
 * transaction before applying local deltas so concurrent multi-tab writes never overwrite
 * each other's practice seconds, attempts, or high scores.
 * Clears pending queue entries ONLY after confirmed transaction commit.
 */
async function flushStoreToFirestoreInternal(
  uid: string,
  localStore: PractitionerStore,
  onStatusChange?: (status: SyncStatus) => void
): Promise<PractitionerStore> {
  if (!uid || !isBrowserOnline()) {
    onStatusChange?.('offline');
    return localStore;
  }

  onStatusChange?.('syncing');

  // Re-read the freshest syncMeta inside the mutex right before transaction
  const syncMeta = await loadSyncMeta();
  const userRef = doc(db, 'users', uid);

  try {
    const syncedSet = new Set(syncMeta.syncedSessionIds);
    const pendingCpIds = Object.keys(syncMeta.pendingChallengeDeltas);
    const pendingSwIds = Object.keys(syncMeta.pendingSwarDeltas);
    const pendingSessIds = syncMeta.pendingSessionIds.filter((id) => !syncedSet.has(id));

    let finalMergedProfile = localStore.profile;
    let finalMergedProgress: Record<string, ChallengeProgressRecord> = {
      ...localStore.challengeProgress,
    };
    let finalMergedSwars: Record<string, SwarMetricRecord> = { ...localStore.swarMetrics };
    let txCloudUpdatedAtMs = 0;
    const newlySyncedSessionIds: string[] = [];

    await runTransaction(db, async (transaction) => {
      // PHASE 1: ALL READS FIRST (Firestore transaction requirement)
      const userSnap = await transaction.get(userRef);
      const existsOnCloud = userSnap.exists();

      const cpIdsToProcess = !existsOnCloud
        ? Object.keys(localStore.challengeProgress)
        : pendingCpIds;
      const swIdsToProcess = !existsOnCloud
        ? Object.keys(localStore.swarMetrics)
        : pendingSwIds;
      const sessIdsToProcess = !existsOnCloud
        ? localStore.recentSessions.map((s) => s.id).filter((id) => !syncedSet.has(id))
        : pendingSessIds;

      const cpRefs = cpIdsToProcess.map((id) =>
        doc(db, 'users', uid, 'challengeProgress', sanitizeId(id, 64))
      );
      const swRefs = swIdsToProcess.map((id) =>
        doc(db, 'users', uid, 'swarMetrics', sanitizeId(id, 16))
      );
      const sessRefs = sessIdsToProcess.map((id) =>
        doc(db, 'users', uid, 'sessions', sanitizeId(id, 128))
      );

      const cpSnaps = await Promise.all(cpRefs.map((ref) => transaction.get(ref)));
      const swSnaps = await Promise.all(swRefs.map((ref) => transaction.get(ref)));
      const sessSnaps = await Promise.all(sessRefs.map((ref) => transaction.get(ref)));

      // PHASE 2: COMPUTE MERGED STATE & WRITE
      let cloudUpdatedAtMs = 0;
      let cloudProfile: PractitionerProfile | null = null;
      if (existsOnCloud) {
        const d = userSnap.data();
        cloudUpdatedAtMs = d.updatedAt?.toMillis ? d.updatedAt.toMillis() : 0;
        txCloudUpdatedAtMs = cloudUpdatedAtMs;
        cloudProfile = {
          displayName: String(d.displayName || 'Vocalist'),
          recommendedSaHz: Number(d.recommendedSaHz || 130.81),
          recommendedSaNote: String(d.recommendedSaNote || 'C3'),
          vocalRegister: String(d.vocalRegister || 'Madhya Baritone'),
          speechFundamentalHz: Number(d.speechFundamentalHz || 0),
          singingRangeMinHz: Number(d.singingRangeMinHz || 0),
          singingRangeMaxHz: Number(d.singingRangeMaxHz || 0),
          onboardingComplete: Boolean(d.onboardingComplete),
          currentLevel: Number(d.currentLevel || 1),
          currentRagaId: String(d.currentRagaId || 'bilawal'),
          practiceStreak: Number(d.practiceStreak || 0),
          lastPracticeDate: String(d.lastPracticeDate || ''),
          totalPracticeSeconds: Number(d.totalPracticeSeconds || 0),
        };
      }

      // Compute merged challengeProgress inside transaction
      const mergedCpMap: Record<string, ChallengeProgressRecord> = { ...localStore.challengeProgress };
      cpIdsToProcess.forEach((rawId, idx) => {
        const localCp = localStore.challengeProgress[rawId];
        if (!localCp) return;
        const cpSnap = cpSnaps[idx];
        const cpId = sanitizeId(localCp.challengeId, 64);
        const deltaAttempts = syncMeta.pendingChallengeDeltas[rawId]?.unsyncedAttempts ?? 0;

        if (cpSnap.exists()) {
          const sd = cpSnap.data();
          const mergedCp: ChallengeProgressRecord = {
            challengeId: cpId,
            level: Math.max(Number(sd.level || 1), localCp.level),
            bestAccuracy: Math.max(Number(sd.bestAccuracy || 0), localCp.bestAccuracy),
            bestStability: Math.max(Number(sd.bestStability || 0), localCp.bestStability),
            attempts: Math.max(Number(sd.attempts || 0) + deltaAttempts, localCp.attempts),
            completed: Boolean(sd.completed) || localCp.completed,
          };
          mergedCpMap[rawId] = mergedCp;
          finalMergedProgress[rawId] = mergedCp;
          transaction.update(cpRefs[idx], {
            level: Math.max(1, Math.min(7, mergedCp.level)),
            bestAccuracy: Math.max(0, Math.min(100, Math.round(mergedCp.bestAccuracy))),
            bestStability: Math.max(0, Math.min(100, Math.round(mergedCp.bestStability))),
            attempts: Math.max(1, mergedCp.attempts),
            completed: Boolean(mergedCp.completed),
            updatedAt: serverTimestamp(),
          });
        } else {
          transaction.set(cpRefs[idx], {
            uid,
            challengeId: cpId,
            level: Math.max(1, Math.min(7, localCp.level)),
            bestAccuracy: Math.max(0, Math.min(100, Math.round(localCp.bestAccuracy))),
            bestStability: Math.max(0, Math.min(100, Math.round(localCp.bestStability))),
            attempts: Math.max(1, localCp.attempts),
            completed: Boolean(localCp.completed),
            updatedAt: serverTimestamp(),
          });
        }
      });

      // Compute merged swarMetrics inside transaction
      swIdsToProcess.forEach((rawSwarId, idx) => {
        const localSwar = localStore.swarMetrics[rawSwarId];
        if (!localSwar) return;
        const swSnap = swSnaps[idx];
        const safeSwarId = sanitizeId(localSwar.swarId, 16);
        const delta = syncMeta.pendingSwarDeltas[rawSwarId];

        if (swSnap.exists()) {
          const sd = swSnap.data();
          const serverAttempts = Number(sd.attempts || 0);
          const countToAdd = delta?.count ?? 0;
          const totalAttempts = Math.max(1, serverAttempts + countToAdd);
          const newAvgAcc =
            countToAdd > 0
              ? Math.round((Number(sd.avgAccuracy || 0) * serverAttempts + delta.sumAccuracy) / totalAttempts)
              : Number(sd.avgAccuracy || localSwar.avgAccuracy);
          const newAvgStab =
            countToAdd > 0
              ? Math.round((Number(sd.avgStability || 0) * serverAttempts + delta.sumStability) / totalAttempts)
              : Number(sd.avgStability || localSwar.avgStability);

          const mergedSwar: SwarMetricRecord = {
            swarId: safeSwarId,
            attempts: totalAttempts,
            bestAccuracy: Math.max(
              0,
              Math.min(100, Math.round(Math.max(Number(sd.bestAccuracy || 0), delta?.maxAccuracy ?? 0, localSwar.bestAccuracy)))
            ),
            avgAccuracy: Math.max(0, Math.min(100, newAvgAcc)),
            avgStability: Math.max(0, Math.min(100, newAvgStab)),
          };
          finalMergedSwars[rawSwarId] = mergedSwar;

          transaction.update(swRefs[idx], {
            attempts: mergedSwar.attempts,
            bestAccuracy: mergedSwar.bestAccuracy,
            avgAccuracy: mergedSwar.avgAccuracy,
            avgStability: mergedSwar.avgStability,
            updatedAt: serverTimestamp(),
          });
        } else {
          finalMergedSwars[rawSwarId] = {
            ...localSwar,
            swarId: safeSwarId,
          };
          transaction.set(swRefs[idx], {
            uid,
            swarId: safeSwarId,
            attempts: Math.max(1, localSwar.attempts),
            bestAccuracy: Math.max(0, Math.min(100, Math.round(localSwar.bestAccuracy))),
            avgAccuracy: Math.max(0, Math.min(100, Math.round(localSwar.avgAccuracy))),
            avgStability: Math.max(0, Math.min(100, Math.round(localSwar.avgStability))),
            updatedAt: serverTimestamp(),
          });
        }
      });

      // Write idempotent session logs (skip if session document already exists on server)
      sessIdsToProcess.forEach((sessId, idx) => {
        const sess = localStore.recentSessions.find((s) => s.id === sessId);
        if (!sess) return;
        newlySyncedSessionIds.push(sess.id);
        if (sessSnaps[idx].exists()) {
          return;
        }
        transaction.set(sessRefs[idx], {
          uid,
          challengeId: sanitizeId(sess.challengeId, 64),
          challengeTitle: (sess.challengeTitle || 'Riyaz Session').slice(0, 120),
          level: Math.max(1, Math.min(7, sess.level)),
          ragaId: sanitizeId(sess.ragaId, 48),
          durationSeconds: Math.max(0, Math.min(7200, Math.round(sess.durationSeconds))),
          accuracyScore: Math.max(0, Math.min(100, Math.round(sess.accuracyScore))),
          stabilityScore: Math.max(0, Math.min(100, Math.round(sess.stabilityScore))),
          centsBias: Math.max(-200, Math.min(200, Math.round(sess.centsBias))),
          passed: Boolean(sess.passed),
          createdAt: serverTimestamp(),
        });
      });

      // Merge and write user profile inside the same transaction
      if (!existsOnCloud) {
        const cleanProfile = sanitizeProfileForFirestore(uid, localStore.profile);
        finalMergedProfile = localStore.profile;
        transaction.set(userRef, {
          ...cleanProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (cloudProfile) {
        const cloudChanged = cloudUpdatedAtMs > syncMeta.baseCloudUpdatedAtMs;
        const localWins =
          syncMeta.pendingProfileSync &&
          (!cloudChanged || syncMeta.localUpdatedAtMs > cloudUpdatedAtMs);
        const chosenBase = localWins ? localStore.profile : cloudProfile;

        const mergedSeconds = Math.max(
          cloudProfile.totalPracticeSeconds + syncMeta.unsyncedPracticeSeconds,
          localStore.profile.totalPracticeSeconds
        );
        let mergedDate = cloudProfile.lastPracticeDate;
        let mergedStreak = cloudProfile.practiceStreak;
        if (localStore.profile.lastPracticeDate > cloudProfile.lastPracticeDate) {
          mergedDate = localStore.profile.lastPracticeDate;
          mergedStreak = localStore.profile.practiceStreak;
        } else if (localStore.profile.lastPracticeDate === cloudProfile.lastPracticeDate) {
          mergedStreak = Math.max(cloudProfile.practiceStreak, localStore.profile.practiceStreak);
        }

        finalMergedProfile = {
          ...chosenBase,
          onboardingComplete: cloudProfile.onboardingComplete || localStore.profile.onboardingComplete,
          currentLevel: computeUnlockedLevel(
            mergedCpMap,
            Math.max(cloudProfile.currentLevel, localStore.profile.currentLevel)
          ),
          practiceStreak: mergedStreak,
          lastPracticeDate: mergedDate,
          totalPracticeSeconds: mergedSeconds,
        };

        const cleanProfile = sanitizeProfileForFirestore(uid, finalMergedProfile);
        transaction.update(userRef, {
          displayName: cleanProfile.displayName,
          recommendedSaHz: cleanProfile.recommendedSaHz,
          recommendedSaNote: cleanProfile.recommendedSaNote,
          vocalRegister: cleanProfile.vocalRegister,
          speechFundamentalHz: cleanProfile.speechFundamentalHz,
          singingRangeMinHz: cleanProfile.singingRangeMinHz,
          singingRangeMaxHz: cleanProfile.singingRangeMaxHz,
          onboardingComplete: cleanProfile.onboardingComplete,
          currentLevel: cleanProfile.currentLevel,
          currentRagaId: cleanProfile.currentRagaId,
          practiceStreak: cleanProfile.practiceStreak,
          lastPracticeDate: cleanProfile.lastPracticeDate,
          totalPracticeSeconds: cleanProfile.totalPracticeSeconds,
          updatedAt: serverTimestamp(),
        });
      }
    });

    await waitForPendingWrites(db);

    let committedServerMs = Math.max(syncMeta.baseCloudUpdatedAtMs, txCloudUpdatedAtMs);
    try {
      const committedSnap = await getDocFromServer(userRef);
      if (committedSnap.exists()) {
        const ts = committedSnap.data()?.updatedAt;
        if (ts?.toMillis) {
          committedServerMs = Math.max(committedServerMs, ts.toMillis());
        }
      }
    } catch {
      // Keep fallback server timestamp if post-commit server read fails
    }

    // Clear ONLY the flushed deltas (preserve any newer local edits made while transaction ran)
    const latestMeta = await loadSyncMeta();
    const remainingSess = latestMeta.pendingSessionIds.filter(
      (id) => !newlySyncedSessionIds.includes(id)
    );
    const remainingCpDeltas = { ...latestMeta.pendingChallengeDeltas };
    for (const id of pendingCpIds) {
      const flushedAttempts = syncMeta.pendingChallengeDeltas[id]?.unsyncedAttempts ?? 0;
      const curAttempts = remainingCpDeltas[id]?.unsyncedAttempts ?? 0;
      if (curAttempts <= flushedAttempts) {
        delete remainingCpDeltas[id];
      } else {
        remainingCpDeltas[id] = { unsyncedAttempts: curAttempts - flushedAttempts };
      }
    }
    const remainingSwDeltas = { ...latestMeta.pendingSwarDeltas };
    for (const id of pendingSwIds) {
      const flushedCount = syncMeta.pendingSwarDeltas[id]?.count ?? 0;
      const cur = remainingSwDeltas[id];
      if (!cur || cur.count <= flushedCount) {
        delete remainingSwDeltas[id];
      }
    }

    const remainingSeconds = Math.max(
      0,
      latestMeta.unsyncedPracticeSeconds - syncMeta.unsyncedPracticeSeconds
    );
    const nowMs = Date.now();
    await saveSyncMeta({
      localUpdatedAtMs: latestMeta.localUpdatedAtMs,
      baseCloudUpdatedAtMs: committedServerMs,
      lastSyncedAtMs: nowMs,
      pendingProfileSync:
        latestMeta.localUpdatedAtMs > syncMeta.localUpdatedAtMs ? latestMeta.pendingProfileSync : false,
      unsyncedPracticeSeconds: remainingSeconds,
      pendingChallengeDeltas: remainingCpDeltas,
      pendingSwarDeltas: remainingSwDeltas,
      pendingSessionIds: remainingSess,
      syncedSessionIds: [...latestMeta.syncedSessionIds, ...newlySyncedSessionIds].slice(-150),
    });

    const syncedStore: PractitionerStore = {
      ...localStore,
      profile: finalMergedProfile,
      challengeProgress: finalMergedProgress,
      swarMetrics: finalMergedSwars,
    };
    saveLocalStore(syncedStore, false);
    onStatusChange?.('synced');
    return syncedStore;
  } catch (error) {
    if (isOfflineOrNetworkError(error)) {
      onStatusChange?.('offline');
      return localStore;
    }
    console.error('Firestore transactional sync failed:', error);
    onStatusChange?.('sync_failed');
    return localStore;
  }
}

export async function flushStoreToFirestore(
  uid: string,
  store: PractitionerStore,
  _syncMeta?: SyncMetadata,
  _userDocAlreadyExists?: boolean,
  onStatusChange?: (status: SyncStatus) => void
): Promise<PractitionerStore> {
  return enqueueSyncTask(() => flushStoreToFirestoreInternal(uid, store, onStatusChange));
}

export async function syncPendingChanges(
  store: PractitionerStore,
  onStatusChange?: (status: SyncStatus) => void
): Promise<PractitionerStore> {
  if (!isBrowserOnline()) {
    onStatusChange?.('offline');
    return store;
  }

  onStatusChange?.('syncing');
  let user = auth.currentUser;
  if (!user) {
    user = await ensureAnonymousAuth(true);
  }
  if (!user) {
    const authErr = getLastAuthError();
    onStatusChange?.(isAuthConfigDisabledError(authErr) ? 'sync_failed' : 'offline');
    return store;
  }

  const syncMeta = await loadSyncMeta();
  if (hasPendingSync(syncMeta)) {
    return flushStoreToFirestore(user.uid, store, syncMeta, undefined, onStatusChange);
  }

  onStatusChange?.('synced');
  return store;
}

export async function saveProfileUpdate(
  store: PractitionerStore,
  patch: Partial<PractitionerProfile>,
  onStatusChange?: (status: SyncStatus) => void
): Promise<PractitionerStore> {
  const nextProfile: PractitionerProfile = {
    ...store.profile,
    ...patch,
  };
  const nextStore: PractitionerStore = {
    ...store,
    profile: nextProfile,
  };
  saveLocalStore(nextStore, true);

  const prevMeta = loadSyncMetaSync();
  const nextMeta: SyncMetadata = {
    ...prevMeta,
    localUpdatedAtMs: Date.now(),
    pendingProfileSync: true,
  };
  await saveSyncMeta(nextMeta);

  void (async () => {
    await auth.authStateReady();
    const uid = auth.currentUser?.uid;
    if (!isBrowserOnline()) {
      onStatusChange?.('offline');
      return;
    }
    if (!uid) {
      const authErr = getLastAuthError();
      onStatusChange?.(isAuthConfigDisabledError(authErr) ? 'sync_failed' : 'offline');
      return;
    }
    await flushStoreToFirestore(uid, nextStore, nextMeta, undefined, onStatusChange);
  })();

  return nextStore;
}

export async function recordCompletedAttempt(
  store: PractitionerStore,
  challenge: RiyazChallenge,
  result: {
    durationSeconds: number;
    accuracyScore: number;
    stabilityScore: number;
    centsBias: number;
    passed: boolean;
  },
  onStatusChange?: (status: SyncStatus) => void
): Promise<PractitionerStore> {
  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();
  let nextStreak = store.profile.practiceStreak;
  if (store.profile.lastPracticeDate === today) {
    nextStreak = Math.max(1, nextStreak);
  } else if (store.profile.lastPracticeDate === yesterday) {
    nextStreak = nextStreak + 1;
  } else {
    nextStreak = 1;
  }

  const prevCp = store.challengeProgress[challenge.id];
  const nextCp: ChallengeProgressRecord = {
    challengeId: challenge.id,
    level: challenge.level,
    bestAccuracy: Math.max(prevCp?.bestAccuracy ?? 0, result.accuracyScore),
    bestStability: Math.max(prevCp?.bestStability ?? 0, result.stabilityScore),
    attempts: (prevCp?.attempts ?? 0) + 1,
    completed: Boolean(prevCp?.completed || result.passed),
  };

  const nextChallengeProgress = {
    ...store.challengeProgress,
    [challenge.id]: nextCp,
  };

  const nextSwarMetrics = { ...store.swarMetrics };
  const uniqueSwarIds = Array.from(
    new Set(challenge.targetSequence.map((t) => t.replace(/^\.|'$/g, '')))
  );

  for (const swarId of uniqueSwarIds) {
    const prevM = nextSwarMetrics[swarId];
    const attempts = (prevM?.attempts ?? 0) + 1;
    const avgAccuracy = prevM
      ? Math.round((prevM.avgAccuracy * prevM.attempts + result.accuracyScore) / attempts)
      : result.accuracyScore;
    const avgStability = prevM
      ? Math.round((prevM.avgStability * prevM.attempts + result.stabilityScore) / attempts)
      : result.stabilityScore;
    nextSwarMetrics[swarId] = {
      swarId,
      attempts,
      bestAccuracy: Math.max(prevM?.bestAccuracy ?? 0, result.accuracyScore),
      avgAccuracy,
      avgStability,
    };
  }

  const nextUnlockedLevel = computeUnlockedLevel(nextChallengeProgress, store.profile.currentLevel);
  const addedDuration = Math.max(1, Math.round(result.durationSeconds));

  const sessionId = `sess_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
  const newSession: PracticeSessionRecord = {
    id: sessionId,
    challengeId: challenge.id,
    challengeTitle: challenge.title,
    level: challenge.level,
    ragaId: challenge.ragaId,
    durationSeconds: addedDuration,
    accuracyScore: result.accuracyScore,
    stabilityScore: result.stabilityScore,
    centsBias: result.centsBias,
    passed: result.passed,
    timestampIso: new Date().toISOString(),
  };

  const nextProfile: PractitionerProfile = {
    ...store.profile,
    currentLevel: nextUnlockedLevel,
    currentRagaId: challenge.ragaId,
    practiceStreak: nextStreak,
    lastPracticeDate: today,
    totalPracticeSeconds: store.profile.totalPracticeSeconds + addedDuration,
  };

  const nextStore: PractitionerStore = {
    profile: nextProfile,
    challengeProgress: nextChallengeProgress,
    swarMetrics: nextSwarMetrics,
    recentSessions: [newSession, ...store.recentSessions].slice(0, 20),
  };
  saveLocalStore(nextStore, true);

  const prevMeta = loadSyncMetaSync();
  const nextCpDeltas = { ...prevMeta.pendingChallengeDeltas };
  nextCpDeltas[challenge.id] = {
    unsyncedAttempts: (nextCpDeltas[challenge.id]?.unsyncedAttempts ?? 0) + 1,
  };

  const nextSwDeltas = { ...prevMeta.pendingSwarDeltas };
  for (const swarId of uniqueSwarIds) {
    const prevD = nextSwDeltas[swarId];
    nextSwDeltas[swarId] = {
      count: (prevD?.count ?? 0) + 1,
      sumAccuracy: (prevD?.sumAccuracy ?? 0) + result.accuracyScore,
      sumStability: (prevD?.sumStability ?? 0) + result.stabilityScore,
      maxAccuracy: Math.max(prevD?.maxAccuracy ?? 0, result.accuracyScore),
    };
  }

  const nextMeta: SyncMetadata = {
    ...prevMeta,
    localUpdatedAtMs: Date.now(),
    pendingProfileSync: true,
    unsyncedPracticeSeconds: prevMeta.unsyncedPracticeSeconds + addedDuration,
    pendingChallengeDeltas: nextCpDeltas,
    pendingSwarDeltas: nextSwDeltas,
    pendingSessionIds: Array.from(new Set([...prevMeta.pendingSessionIds, sessionId])),
  };
  await saveSyncMeta(nextMeta);

  void (async () => {
    await auth.authStateReady();
    const uid = auth.currentUser?.uid;
    if (!isBrowserOnline()) {
      onStatusChange?.('offline');
      return;
    }
    if (!uid) {
      const authErr = getLastAuthError();
      onStatusChange?.(isAuthConfigDisabledError(authErr) ? 'sync_failed' : 'offline');
      return;
    }
    await flushStoreToFirestore(uid, nextStore, nextMeta, undefined, onStatusChange);
  })();

  return nextStore;
}

/**
 * Subscribes to live profile updates from another tab/device while skipping
 * unconfirmed local-cache echoes so multi-tab updates stay in sync.
 */
export function subscribeToCloudProfile(
  uid: string,
  onRemoteProfileUpdate: (
    cloudProfile: PractitionerProfile,
    cloudUpdatedAtMs: number
  ) => void
): () => void {
  const userRef = doc(db, 'users', uid);
  return onSnapshot(
    userRef,
    (snap) => {
      if (!snap.exists() || snap.metadata.hasPendingWrites) return;
      const d = snap.data();
      const cloudUpdatedAtMs = d.updatedAt?.toMillis ? d.updatedAt.toMillis() : 0;
      const cloudProfile: PractitionerProfile = {
        displayName: String(d.displayName || 'Vocalist'),
        recommendedSaHz: Number(d.recommendedSaHz || 130.81),
        recommendedSaNote: String(d.recommendedSaNote || 'C3'),
        vocalRegister: String(d.vocalRegister || 'Madhya Baritone'),
        speechFundamentalHz: Number(d.speechFundamentalHz || 0),
        singingRangeMinHz: Number(d.singingRangeMinHz || 0),
        singingRangeMaxHz: Number(d.singingRangeMaxHz || 0),
        onboardingComplete: Boolean(d.onboardingComplete),
        currentLevel: Number(d.currentLevel || 1),
        currentRagaId: String(d.currentRagaId || 'bilawal'),
        practiceStreak: Number(d.practiceStreak || 0),
        lastPracticeDate: String(d.lastPracticeDate || ''),
        totalPracticeSeconds: Number(d.totalPracticeSeconds || 0),
      };
      onRemoteProfileUpdate(cloudProfile, cloudUpdatedAtMs);
    },
    (error) => {
      if (!isOfflineOrNetworkError(error)) {
        console.warn('Profile snapshot listener error:', error);
      }
    }
  );
}

export async function mergeRemoteProfileUpdate(
  currentStore: PractitionerStore,
  cloudProfile: PractitionerProfile,
  cloudUpdatedAtMs: number
): Promise<PractitionerStore> {
  const syncMeta = await loadSyncMeta();
  const merged = mergeCloudAndLocalStores({
    cloudProfile,
    cloudUpdatedAtMs,
    cloudProgress: currentStore.challengeProgress,
    cloudSwars: currentStore.swarMetrics,
    cloudSessions: currentStore.recentSessions,
    localStore: currentStore,
    syncMeta,
  });
  saveLocalStore(merged, false);
  if (cloudUpdatedAtMs > syncMeta.baseCloudUpdatedAtMs) {
    await saveSyncMeta({
      ...syncMeta,
      baseCloudUpdatedAtMs: cloudUpdatedAtMs,
    });
  }
  return merged;
}

export { DEFAULT_SYNC_META };
