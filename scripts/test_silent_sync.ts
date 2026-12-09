import assert from 'node:assert/strict';
import { deleteApp, initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  disableNetwork,
  doc,
  enableNetwork,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

// Install deterministic in-memory localStorage shim BEFORE importing progressService/offlineSyncStore
// so real loadLocalStore / saveSyncMeta / recordCompletedAttempt / syncPendingChanges can execute in Node E2E tests.
const memStorage = new Map<string, string>();
if (typeof (globalThis as Record<string, unknown>).localStorage === 'undefined') {
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k: string) => (memStorage.has(k) ? memStorage.get(k)! : null),
      setItem: (k: string, v: string) => {
        memStorage.set(k, String(v));
      },
      removeItem: (k: string) => {
        memStorage.delete(k);
      },
      clear: () => {
        memStorage.clear();
      },
    },
    configurable: true,
  });
}

import { createDemoPitchSample } from '../src/audio/pitchDemoSimulator';
import { RIYAZ_CHALLENGES } from '../src/curriculum/riyazCurriculum';
import {
  auth,
  db,
  ensureAnonymousAuth,
  isAuthConfigDisabledError,
  isOfflineOrNetworkError,
} from '../src/lib/firebase';
import { hasPendingSync, loadSyncMeta, saveSyncMeta } from '../src/services/offlineSyncStore';
import {
  DEFAULT_PROFILE,
  SyncStatus,
  createInitialStore,
  flushStoreToFirestore,
  loadAndSyncFirestoreStore,
  mergeCloudAndLocalStores,
  recordCompletedAttempt,
  sanitizeProfileForFirestore,
  saveProfileUpdate,
  syncPendingChanges,
} from '../src/services/progressService';

async function expectPermissionDenied(fn: () => Promise<unknown>, label: string): Promise<void> {
  let denied = false;
  try {
    await fn();
  } catch (err) {
    const msg = String(err).toLowerCase();
    const code = ((err as { code?: string })?.code || '').toLowerCase();
    denied = code.includes('permission') || msg.includes('permission');
  }
  assert.equal(denied, true, `Expected PERMISSION_DENIED for: ${label}`);
}

async function runTests() {
  console.log('--- SvaraSadhana Production-Readiness Verification Suite ---');
  console.log(
    `Target Project: ${firebaseConfig.projectId} | Database: ${firebaseConfig.firestoreDatabaseId}`
  );

  // Test A: Conflict resolution & clock-skew safety
  console.log('\n[Test A] Conflict resolution: newer cloud data preserved & clock-skew protected');
  const staleLocal = {
    profile: {
      displayName: 'Vocalist',
      recommendedSaHz: 130.81,
      recommendedSaNote: 'C3',
      vocalRegister: 'Madhya Baritone',
      speechFundamentalHz: 120,
      singingRangeMinHz: 100,
      singingRangeMaxHz: 320,
      onboardingComplete: true,
      currentLevel: 1,
      currentRagaId: 'bilawal',
      practiceStreak: 1,
      lastPracticeDate: '2026-12-08',
      totalPracticeSeconds: 60,
    },
    challengeProgress: {
      l1_sa: { challengeId: 'l1_sa', level: 1, bestAccuracy: 74, bestStability: 70, attempts: 1, completed: true },
    },
    swarMetrics: {
      S: { swarId: 'S', attempts: 1, bestAccuracy: 74, avgAccuracy: 74, avgStability: 70 },
    },
    recentSessions: [
      {
        id: 'sess_old_1',
        challengeId: 'l1_sa',
        challengeTitle: 'Hold Shadja (Sa)',
        level: 1,
        ragaId: 'bilawal',
        durationSeconds: 10,
        accuracyScore: 74,
        stabilityScore: 70,
        centsBias: 2,
        passed: true,
        timestampIso: '2026-12-08T10:00:00.000Z',
      },
    ],
  };

  const newerCloudProfile = {
    ...staleLocal.profile,
    recommendedSaHz: 138.59,
    recommendedSaNote: 'C#3',
    currentLevel: 2,
    currentRagaId: 'yaman',
    practiceStreak: 3,
    lastPracticeDate: '2026-12-09',
    totalPracticeSeconds: 300,
  };

  const mergedNewerCloud = mergeCloudAndLocalStores({
    cloudProfile: newerCloudProfile,
    cloudUpdatedAtMs: 20000,
    cloudProgress: {
      l1_sa: { challengeId: 'l1_sa', level: 1, bestAccuracy: 88, bestStability: 84, attempts: 3, completed: true },
    },
    cloudSwars: {
      S: { swarId: 'S', attempts: 3, bestAccuracy: 88, avgAccuracy: 85, avgStability: 82 },
    },
    cloudSessions: [
      {
        id: 'sess_cloud_2',
        challengeId: 'l1_sa',
        challengeTitle: 'Hold Shadja (Sa)',
        level: 1,
        ragaId: 'bilawal',
        durationSeconds: 15,
        accuracyScore: 88,
        stabilityScore: 84,
        centsBias: -1,
        passed: true,
        timestampIso: '2026-12-09T01:00:00.000Z',
      },
    ],
    localStore: staleLocal,
    syncMeta: {
      localUpdatedAtMs: 10000,
      baseCloudUpdatedAtMs: 10000,
      lastSyncedAtMs: 10000,
      pendingProfileSync: false,
      unsyncedPracticeSeconds: 0,
      pendingChallengeDeltas: {},
      pendingSwarDeltas: {},
      pendingSessionIds: [],
      syncedSessionIds: ['sess_old_1'],
    },
  });

  assert.equal(mergedNewerCloud.profile.recommendedSaNote, 'C#3');
  assert.equal(mergedNewerCloud.profile.currentLevel, 2);
  assert.equal(mergedNewerCloud.profile.totalPracticeSeconds, 300);
  assert.equal(mergedNewerCloud.challengeProgress.l1_sa.bestAccuracy, 88);
  assert.equal(mergedNewerCloud.recentSessions.length, 2);

  const skewedLocalEdit = {
    ...staleLocal,
    profile: {
      ...newerCloudProfile,
      recommendedSaHz: 146.83,
      recommendedSaNote: 'D3',
    },
  };
  const mergedSkewedLocal = mergeCloudAndLocalStores({
    cloudProfile: newerCloudProfile,
    cloudUpdatedAtMs: 50000,
    cloudProgress: {},
    cloudSwars: {},
    cloudSessions: [],
    localStore: skewedLocalEdit,
    syncMeta: {
      localUpdatedAtMs: 12000,
      baseCloudUpdatedAtMs: 50000,
      lastSyncedAtMs: 11000,
      pendingProfileSync: true,
      unsyncedPracticeSeconds: 0,
      pendingChallengeDeltas: {},
      pendingSwarDeltas: {},
      pendingSessionIds: [],
      syncedSessionIds: [],
    },
  });
  assert.equal(mergedSkewedLocal.profile.recommendedSaNote, 'D3');
  console.log('PASS: Newer cloud state preserved and clock-skewed local edit won cleanly.');

  // Test B: Concurrent multi-tab delta merge & duplicate session prevention
  console.log('\n[Test B] Multi-tab delta merge, weighted swarMetrics & duplicate session prevention');
  const mergedMultiTab = mergeCloudAndLocalStores({
    cloudProfile: newerCloudProfile,
    cloudUpdatedAtMs: 25000,
    cloudProgress: {
      l1_sa: { challengeId: 'l1_sa', level: 1, bestAccuracy: 88, bestStability: 84, attempts: 3, completed: true },
    },
    cloudSwars: {
      S: { swarId: 'S', attempts: 3, bestAccuracy: 88, avgAccuracy: 80, avgStability: 80 },
    },
    cloudSessions: [
      {
        id: 'sess_offline_3',
        challengeId: 'l1_re',
        challengeTitle: 'Hold Shuddha Rishabh (Re)',
        level: 1,
        ragaId: 'bilawal',
        durationSeconds: 12,
        accuracyScore: 81,
        stabilityScore: 79,
        centsBias: 4,
        passed: true,
        timestampIso: '2026-12-09T01:10:00.000Z',
      },
    ],
    localStore: {
      profile: { ...newerCloudProfile, totalPracticeSeconds: 85 },
      challengeProgress: {
        l1_sa: { challengeId: 'l1_sa', level: 1, bestAccuracy: 92, bestStability: 86, attempts: 2, completed: true },
        l1_re: { challengeId: 'l1_re', level: 1, bestAccuracy: 81, bestStability: 79, attempts: 1, completed: true },
      },
      swarMetrics: {
        S: { swarId: 'S', attempts: 2, bestAccuracy: 92, avgAccuracy: 90, avgStability: 88 },
        R: { swarId: 'R', attempts: 1, bestAccuracy: 81, avgAccuracy: 81, avgStability: 79 },
      },
      recentSessions: [
        {
          id: 'sess_offline_3',
          challengeId: 'l1_re',
          challengeTitle: 'Hold Shuddha Rishabh (Re)',
          level: 1,
          ragaId: 'bilawal',
          durationSeconds: 12,
          accuracyScore: 81,
          stabilityScore: 79,
          centsBias: 4,
          passed: true,
          timestampIso: '2026-12-09T01:10:00.000Z',
        },
      ],
    },
    syncMeta: {
      localUpdatedAtMs: 30000,
      baseCloudUpdatedAtMs: 20000,
      lastSyncedAtMs: 20000,
      pendingProfileSync: true,
      unsyncedPracticeSeconds: 25,
      pendingChallengeDeltas: {
        l1_sa: { unsyncedAttempts: 1 },
        l1_re: { unsyncedAttempts: 1 },
      },
      pendingSwarDeltas: {
        S: { count: 1, sumAccuracy: 92, sumStability: 86, maxAccuracy: 92 },
        R: { count: 1, sumAccuracy: 81, sumStability: 79, maxAccuracy: 81 },
      },
      pendingSessionIds: ['sess_offline_3'],
      syncedSessionIds: [],
    },
  });

  assert.equal(mergedMultiTab.profile.totalPracticeSeconds, 325);
  assert.equal(mergedMultiTab.challengeProgress.l1_sa.attempts, 4);
  assert.equal(mergedMultiTab.challengeProgress.l1_sa.bestAccuracy, 92);
  assert.equal(mergedMultiTab.challengeProgress.l1_re.completed, true);
  assert.equal(mergedMultiTab.swarMetrics.S.attempts, 4);
  assert.equal(mergedMultiTab.swarMetrics.S.avgAccuracy, 83);
  assert.equal(mergedMultiTab.swarMetrics.S.bestAccuracy, 92);
  assert.equal(mergedMultiTab.recentSessions.length, 1);
  console.log('PASS: Multi-tab deltas preserved seconds, attempts, weighted averages, and deduplicated sessions.');

  // Test C: Live silent Anonymous Auth via app's ensureAnonymousAuth() + error helpers
  console.log('\n[Test C] App ensureAnonymousAuth() live test, error classification & schema bounds');
  const appAnonUser = await ensureAnonymousAuth(true);
  assert.ok(appAnonUser && appAnonUser.uid, 'ensureAnonymousAuth() must return a live anonymous user');
  assert.equal(appAnonUser.isAnonymous, true);
  // Second call must reuse the same UID (never create a new anonymous account)
  const reusedAnonUser = await ensureAnonymousAuth(false);
  assert.equal(reusedAnonUser?.uid, appAnonUser.uid, 'ensureAnonymousAuth() must reuse existing session');
  console.log(`PASS: ensureAnonymousAuth() initialized and reused live UID (${appAnonUser.uid}).`);

  assert.equal(isOfflineOrNetworkError(new Error('Failed to get document because the client is offline.')), true);
  assert.equal(isOfflineOrNetworkError({ code: 'auth/network-request-failed' }), true);
  assert.equal(isOfflineOrNetworkError(new Error('permission-denied')), false);
  assert.equal(isAuthConfigDisabledError('auth/admin-restricted-operation'), true);
  assert.equal(isAuthConfigDisabledError('auth/operation-not-allowed'), true);
  assert.equal(isAuthConfigDisabledError('offline'), false);
  assert.equal(
    hasPendingSync({
      localUpdatedAtMs: 1,
      baseCloudUpdatedAtMs: 0,
      lastSyncedAtMs: 0,
      pendingProfileSync: true,
      unsyncedPracticeSeconds: 5,
      pendingChallengeDeltas: {},
      pendingSwarDeltas: {},
      pendingSessionIds: [],
      syncedSessionIds: [],
    }),
    true
  );
  const sanitized = sanitizeProfileForFirestore('uid_123', {
    ...DEFAULT_PROFILE,
    recommendedSaHz: 9999,
    currentLevel: 99,
  });
  assert.equal(sanitized.recommendedSaHz, 600);
  assert.equal(sanitized.currentLevel, 7);
  console.log('PASS: Error classification and schema sanitization verified.');

  // Test D: Live Firestore Rules & Cross-User Isolation + Adversarial Payloads
  console.log('\n[Test D] Live Firestore Rules, Cross-User Isolation & Adversarial Payload Enforcement');
  const appA = initializeApp(firebaseConfig, 'test-anon-a');
  const appB = initializeApp(firebaseConfig, 'test-anon-b');
  const authA = getAuth(appA);
  const authB = getAuth(appB);
  const dbA = getFirestore(appA, firebaseConfig.firestoreDatabaseId);
  const dbB = getFirestore(appB, firebaseConfig.firestoreDatabaseId);

  try {
    const credA = await signInAnonymously(authA);
    const uidA = credA.user.uid;
    assert.ok(uidA);
    assert.equal(credA.user.isAnonymous, true);
    assert.equal(authA.currentUser?.uid, uidA);

    const batch = writeBatch(dbA);
    batch.set(doc(dbA, 'users', uidA), {
      uid: uidA,
      displayName: 'Test Sadhaka',
      recommendedSaHz: 138.59,
      recommendedSaNote: 'C#3',
      vocalRegister: 'Madhya Baritone',
      speechFundamentalHz: 128,
      singingRangeMinHz: 105,
      singingRangeMaxHz: 330,
      onboardingComplete: true,
      currentLevel: 1,
      currentRagaId: 'bilawal',
      practiceStreak: 1,
      lastPracticeDate: '2026-12-09',
      totalPracticeSeconds: 45,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(dbA, 'users', uidA, 'challengeProgress', 'l1_sa'), {
      uid: uidA,
      challengeId: 'l1_sa',
      level: 1,
      bestAccuracy: 86,
      bestStability: 82,
      attempts: 1,
      completed: true,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(dbA, 'users', uidA, 'swarMetrics', 'S'), {
      uid: uidA,
      swarId: 'S',
      attempts: 1,
      bestAccuracy: 86,
      avgAccuracy: 86,
      avgStability: 82,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(dbA, 'users', uidA, 'sessions', 'sess_test_1'), {
      uid: uidA,
      challengeId: 'l1_sa',
      challengeTitle: 'Hold Shadja (Sa)',
      level: 1,
      ragaId: 'bilawal',
      durationSeconds: 45,
      accuracyScore: 86,
      stabilityScore: 82,
      centsBias: -2,
      passed: true,
      createdAt: serverTimestamp(),
    });
    await batch.commit();

    const readProfile = await getDoc(doc(dbA, 'users', uidA));
    assert.equal(readProfile.exists(), true);
    assert.equal(readProfile.data()?.recommendedSaNote, 'C#3');

    const sessSnap = await getDocs(
      query(collection(dbA, 'users', uidA, 'sessions'), where('uid', '==', uidA), limit(5))
    );
    assert.equal(sessSnap.size, 1);

    await updateDoc(doc(dbA, 'users', uidA), {
      totalPracticeSeconds: 60,
      updatedAt: serverTimestamp(),
    });
    const updatedProfile = await getDoc(doc(dbA, 'users', uidA));
    assert.equal(updatedProfile.data()?.totalPracticeSeconds, 60);
    console.log('PASS: User A CRUD verified across users, challengeProgress, swarMetrics, sessions.');

    // Cross-user isolation checks
    const credB = await signInAnonymously(authB);
    const uidB = credB.user.uid;
    assert.notEqual(uidA, uidB);

    await expectPermissionDenied(() => getDoc(doc(dbB, 'users', uidA)), 'Cross-user profile get');
    await expectPermissionDenied(
      () => getDocs(query(collection(dbB, 'users', uidA, 'sessions'), where('uid', '==', uidA), limit(5))),
      'Cross-user sessions list'
    );
    await expectPermissionDenied(
      () => getDocs(query(collection(dbB, 'users', uidA, 'challengeProgress'), where('uid', '==', uidA), limit(5))),
      'Cross-user challengeProgress list'
    );
    await expectPermissionDenied(
      () => getDocs(query(collection(dbB, 'users', uidA, 'swarMetrics'), where('uid', '==', uidA), limit(5))),
      'Cross-user swarMetrics list'
    );
    await expectPermissionDenied(
      () => getDocs(query(collection(dbB, 'users'), limit(5))),
      'Root /users collection list scraping'
    );
    await expectPermissionDenied(
      () =>
        setDoc(doc(dbB, 'users', uidA, 'sessions', 'sess_hack'), {
          uid: uidA,
          challengeId: 'l1_sa',
          challengeTitle: 'Hack',
          level: 1,
          ragaId: 'bilawal',
          durationSeconds: 10,
          accuracyScore: 99,
          stabilityScore: 99,
          centsBias: 0,
          passed: true,
          createdAt: serverTimestamp(),
        }),
      'Cross-user session write'
    );

    // Adversarial payload rejections against live rules (as User A & User B)
    await expectPermissionDenied(
      () =>
        setDoc(doc(dbB, 'users', uidB), {
          uid: uidA, // Identity spoofing
          displayName: 'Spoof',
          recommendedSaHz: 130,
          recommendedSaNote: 'C3',
          vocalRegister: 'Madhya',
          speechFundamentalHz: 120,
          singingRangeMinHz: 100,
          singingRangeMaxHz: 300,
          onboardingComplete: true,
          currentLevel: 1,
          currentRagaId: 'bilawal',
          practiceStreak: 0,
          lastPracticeDate: '',
          totalPracticeSeconds: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      'Identity spoofing uid mismatch'
    );

    await expectPermissionDenied(
      () =>
        setDoc(doc(dbB, 'users', uidB), {
          uid: uidB,
          displayName: 'Shadow',
          isAdmin: true, // Shadow field
          recommendedSaHz: 130,
          recommendedSaNote: 'C3',
          vocalRegister: 'Madhya',
          speechFundamentalHz: 120,
          singingRangeMinHz: 100,
          singingRangeMaxHz: 300,
          onboardingComplete: true,
          currentLevel: 1,
          currentRagaId: 'bilawal',
          practiceStreak: 0,
          lastPracticeDate: '',
          totalPracticeSeconds: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      'Shadow field injection'
    );

    await expectPermissionDenied(
      () =>
        updateDoc(doc(dbA, 'users', uidA), {
          recommendedSaHz: 99999,
          updatedAt: serverTimestamp(),
        }),
      'Out-of-bounds recommendedSaHz'
    );

    await expectPermissionDenied(
      () =>
        updateDoc(doc(dbA, 'users', uidA), {
          currentLevel: 99,
          updatedAt: serverTimestamp(),
        }),
      'Level bypass currentLevel=99'
    );

    await expectPermissionDenied(
      () =>
        updateDoc(doc(dbA, 'users', uidA), {
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      'Mutating immutable createdAt'
    );

    await expectPermissionDenied(
      () =>
        updateDoc(doc(dbA, 'users', uidA, 'sessions', 'sess_test_1'), {
          accuracyScore: 100,
        }),
      'Mutating immutable session doc'
    );

    await expectPermissionDenied(
      () => deleteDoc(doc(dbA, 'users', uidA, 'sessions', 'sess_test_1')),
      'Deleting immutable session doc'
    );

    console.log('PASS: Cross-user isolation and 7 live adversarial Firestore rule rejections verified.');
  } finally {
    await deleteApp(appA);
    await deleteApp(appB);
  }

  // Test E: Live progressService.ts E2E (transactions, duplicate session idempotency, concurrent deltas, offline -> online flush)
  console.log('\n[Test E] Live progressService.ts E2E: transactions, idempotency, concurrency, offline queue');
  const liveUid = auth.currentUser!.uid;
  const statuses: SyncStatus[] = [];
  const onStatus = (s: SyncStatus) => statuses.push(s);

  // 1. Initial loadAndSyncFirestoreStore + onboarding profile save
  let store = await loadAndSyncFirestoreStore(liveUid, createInitialStore(), onStatus);
  assert.equal(statuses.at(-1), 'synced');

  store = await saveProfileUpdate(
    store,
    {
      recommendedSaHz: 146.83,
      recommendedSaNote: 'D3',
      vocalRegister: 'Madhya Baritone',
      speechFundamentalHz: 124,
      singingRangeMinHz: 110,
      singingRangeMaxHz: 340,
      onboardingComplete: true,
    },
    onStatus
  );
  // Give background async flush in saveProfileUpdate a brief moment, then ensure synced via syncPendingChanges
  await new Promise((r) => setTimeout(r, 400));
  store = await syncPendingChanges(store, onStatus);
  assert.equal(statuses.at(-1), 'synced');

  // 2. Concurrent multi-tab update simulation against LIVE Firestore
  // First simulate Tab 1 practicing challenge l1_sa (20s, acc 80) and committing cleanly
  const saChallenge = RIYAZ_CHALLENGES[0];
  store = await recordCompletedAttempt(
    store,
    saChallenge,
    { durationSeconds: 20, accuracyScore: 80, stabilityScore: 78, centsBias: 2, passed: true },
    onStatus
  );
  await new Promise((r) => setTimeout(r, 500));
  store = await syncPendingChanges(store, onStatus);

  const cloudAfterTab1 = await getDoc(doc(db, 'users', liveUid));
  assert.equal(cloudAfterTab1.data()?.totalPracticeSeconds, 20);
  const cpAfterTab1 = await getDoc(doc(db, 'users', liveUid, 'challengeProgress', saChallenge.id));
  assert.equal(cpAfterTab1.data()?.attempts, 1);

  // Now simulate Tab 2 having stale local store (0s, 0 attempts) with queued +15s and 1 attempt (acc 94)
  const staleTab2Store = {
    ...createInitialStore(),
    profile: { ...store.profile, totalPracticeSeconds: 15 },
    challengeProgress: {
      [saChallenge.id]: {
        challengeId: saChallenge.id,
        level: saChallenge.level,
        bestAccuracy: 94,
        bestStability: 90,
        attempts: 1,
        completed: true,
      },
    },
    swarMetrics: {
      S: { swarId: 'S', attempts: 1, bestAccuracy: 94, avgAccuracy: 94, avgStability: 90 },
    },
    recentSessions: [
      {
        id: 'sess_tab2_concurrent_1',
        challengeId: saChallenge.id,
        challengeTitle: saChallenge.title,
        level: saChallenge.level,
        ragaId: saChallenge.ragaId,
        durationSeconds: 15,
        accuracyScore: 94,
        stabilityScore: 90,
        centsBias: -1,
        passed: true,
        timestampIso: new Date().toISOString(),
      },
    ],
  };

  await saveSyncMeta({
    localUpdatedAtMs: Date.now(),
    baseCloudUpdatedAtMs: 0,
    lastSyncedAtMs: 0,
    pendingProfileSync: true,
    unsyncedPracticeSeconds: 15,
    pendingChallengeDeltas: { [saChallenge.id]: { unsyncedAttempts: 1 } },
    pendingSwarDeltas: { S: { count: 1, sumAccuracy: 94, sumStability: 90, maxAccuracy: 94 } },
    pendingSessionIds: ['sess_tab2_concurrent_1'],
    syncedSessionIds: [],
  });

  const mergedLiveTab2 = await flushStoreToFirestore(liveUid, staleTab2Store, undefined, undefined, onStatus);
  assert.equal(mergedLiveTab2.profile.totalPracticeSeconds, 35, 'Both Tab 1 (20s) + Tab 2 (15s) seconds must be preserved!');
  assert.equal(mergedLiveTab2.challengeProgress[saChallenge.id].attempts, 2, 'Both Tab 1 + Tab 2 attempts preserved!');
  assert.equal(mergedLiveTab2.challengeProgress[saChallenge.id].bestAccuracy, 94);
  assert.equal(mergedLiveTab2.swarMetrics.S.attempts, 2);
  assert.equal(mergedLiveTab2.swarMetrics.S.avgAccuracy, 87); // (80 + 94)/2 = 87

  // 3. Duplicate session idempotency check: re-queue the already committed session ID and flush again
  await saveSyncMeta({
    localUpdatedAtMs: Date.now(),
    baseCloudUpdatedAtMs: Date.now(),
    lastSyncedAtMs: Date.now(),
    pendingProfileSync: false,
    unsyncedPracticeSeconds: 0,
    pendingChallengeDeltas: {},
    pendingSwarDeltas: {},
    pendingSessionIds: ['sess_tab2_concurrent_1'],
    syncedSessionIds: [],
  });
  await flushStoreToFirestore(liveUid, staleTab2Store, undefined, undefined, onStatus);
  const dupCheckSnap = await getDocs(
    query(collection(db, 'users', liveUid, 'sessions'), where('uid', '==', liveUid), limit(50))
  );
  const tab2Matches = dupCheckSnap.docs.filter((d) => d.id === 'sess_tab2_concurrent_1');
  assert.equal(tab2Matches.length, 1, 'Duplicate session document must not be created');

  // 4. Offline Riyaz -> Reconnect -> Queued Synchronization
  const originalNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {
    value: { onLine: false },
    configurable: true,
  });
  await disableNetwork(db);

  const reChallenge = RIYAZ_CHALLENGES[1];
  const offlineStore = await recordCompletedAttempt(
    mergedLiveTab2,
    reChallenge,
    { durationSeconds: 18, accuracyScore: 85, stabilityScore: 82, centsBias: 3, passed: true },
    onStatus
  );
  await new Promise((r) => setTimeout(r, 300));
  assert.equal(statuses.at(-1), 'offline', 'Sync status must report offline while disconnected');
  assert.equal(offlineStore.profile.totalPracticeSeconds, 53); // 35 + 18
  const offlineMeta = await loadSyncMeta();
  assert.equal(hasPendingSync(offlineMeta), true, 'Offline practice deltas must remain queued while offline');
  assert.equal(offlineMeta.unsyncedPracticeSeconds, 18);

  // Reconnect and flush
  Object.defineProperty(globalThis, 'navigator', {
    value: { onLine: true },
    configurable: true,
  });
  await enableNetwork(db);
  const reconnectedStore = await syncPendingChanges(offlineStore, onStatus);
  if (originalNavigatorDesc) {
    Object.defineProperty(globalThis, 'navigator', originalNavigatorDesc);
  }
  const postReconnectMeta = await loadSyncMeta();
  assert.equal(hasPendingSync(postReconnectMeta), false, 'Queue must clear after successful reconnection flush');
  assert.equal(reconnectedStore.profile.totalPracticeSeconds, 53);

  const cloudFinal = await getDoc(doc(db, 'users', liveUid));
  assert.equal(cloudFinal.data()?.totalPracticeSeconds, 53);
  assert.equal(cloudFinal.data()?.recommendedSaNote, 'D3');
  const cloudReCp = await getDoc(doc(db, 'users', liveUid, 'challengeProgress', reChallenge.id));
  assert.equal(cloudReCp.data()?.completed, true);
  assert.equal(cloudReCp.data()?.attempts, 1);

  console.log('PASS: Live progressService E2E passed (transactions, idempotency, concurrent deltas, offline/reconnect).');

  // Test F: Demo Mode Pitch Simulator sanity check
  console.log('\n[Test F] Demo Mode pitch simulator verification (isolated from Firestore/progress)');
  const simSa = createDemoPitchSample({
    targetSequence: ['S', 'R', 'G'],
    saHz: 130.81,
    elapsedMs: 100,
    noteDurationMs: 1200,
  });
  assert.equal(simSa.activeNoteIndex, 0);
  assert.ok(simSa.sample.frequencyHz && simSa.sample.frequencyHz > 125 && simSa.sample.frequencyHz < 136);
  const simGa = createDemoPitchSample({
    targetSequence: ['S', 'R', 'G'],
    saHz: 130.81,
    elapsedMs: 2600,
    noteDurationMs: 1200,
  });
  assert.equal(simGa.activeNoteIndex, 2);
  assert.ok(simGa.sample.swarInfo?.displayNotation.includes('G'));
  console.log('PASS: Demo Mode pitch simulator produces realistic target-relative frames cleanly.');
}

runTests()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('Test failed:', err);
    process.exit(1);
  });
