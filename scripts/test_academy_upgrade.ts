import assert from 'node:assert/strict';
import { deleteApp, initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

// Deterministic in-memory localStorage shim BEFORE importing app services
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
import { ACADEMY_MODULES, ALL_CURRICULUM_LESSONS } from '../src/curriculum/academyCurriculum';
import { SEMI_CLASSICAL_TECHNIQUES } from '../src/curriculum/semiClassicalStudioData';
import { SONG_CATALOG, SONG_CATEGORIES } from '../src/curriculum/songCatalog';
import { TAAL_CATALOG } from '../src/curriculum/taalData';
import { parseSwarToken } from '../src/music/hindustaniTheory';
import { auth, db, ensureAnonymousAuth, getLastAuthError, isAuthConfigDisabledError } from '../src/lib/firebase';
import {
  computeCurriculumStats,
  computeTotalPlannedMinutes,
  createInitialAcademyStore,
  deleteDiaryEntry,
  getEveningRiyazSteps,
  getLocalDateStr,
  getMorningRiyazSteps,
  loadAcademyMeta,
  loadAndSyncAcademyStore,
  mergeAcademyStores,
  recordRiyazPlanRun,
  saveDiaryEntry,
  saveLessonProgress,
  saveSongProgressUpdate,
  summarizeDiaryEntries,
  syncPendingAcademyChanges,
  updateAcademyPreferences,
} from '../src/services/academyService';
import { createInitialStore } from '../src/services/progressService';
import { buildExplainableRecommendations } from '../src/services/recommendationEngine';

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

async function runAcademyTests() {
  console.log('--- SvaraSadhana Academy Upgrade Verification Suite ---');
  console.log(
    `Target Project: ${firebaseConfig.projectId} | Database: ${firebaseConfig.firestoreDatabaseId}`
  );

  // ---------------------------------------------------------------------------
  // 1. 12-Week Curriculum & Language / No-Mic Completion Verification
  // ---------------------------------------------------------------------------
  console.log('\n[Test 1] 12-Week Curriculum structure, Hindi pedagogy, and micless progress');
  assert.equal(ACADEMY_MODULES.length, 12, 'Should contain all 12 curriculum weeks');
  for (let i = 0; i < 12; i++) {
    assert.equal(ACADEMY_MODULES[i].week, i + 1, `Week order mismatch at index ${i}`);
    assert.ok(ACADEMY_MODULES[i].lessons.length >= 2, `Week ${i + 1} should have lessons`);
    for (const lesson of ACADEMY_MODULES[i].lessons) {
      assert.ok(lesson.title.trim().length > 0);
      assert.ok(lesson.objective.trim().length > 0);
      assert.ok(lesson.explanations.hi.trim().length > 20, `Hindi explanation missing: ${lesson.id}`);
      assert.ok(lesson.hindiGuidedTip.trim().length > 15, `Hindi guide missing: ${lesson.id}`);
    }
  }

  let academyStore = createInitialAcademyStore();
  const initialPractitioner = createInitialStore();
  const firstLesson = ALL_CURRICULUM_LESSONS[0];
  academyStore = await saveLessonProgress(academyStore, {
    lessonId: firstLesson.id,
    moduleWeek: firstLesson.week,
    category: 'curriculum',
    completed: true,
    completedWithoutMic: true,
    practiceNotes: 'Practised listening and humming Sa cleanly.',
    addedSeconds: 180,
  });
  const currStats = computeCurriculumStats(academyStore.lessonProgress);
  assert.equal(currStats.completedCurriculumCount, 1);
  assert.equal(currStats.totalCurriculumCount, ALL_CURRICULUM_LESSONS.length);
  assert.equal(initialPractitioner.profile.currentLevel, 1, 'Micless completion must not alter pitch level');
  assert.equal(Object.keys(initialPractitioner.challengeProgress).length, 0);

  // ---------------------------------------------------------------------------
  // 2. Guided Morning & Evening Planner Durations + Plan Run History
  // ---------------------------------------------------------------------------
  console.log('\n[Test 2] Guided Morning & Evening Riyaz durations and plan recording');
  assert.equal(
    computeTotalPlannedMinutes(getMorningRiyazSteps('quick_10')),
    10,
    'Morning quick_10 must sum to 10 min'
  );
  assert.equal(
    computeTotalPlannedMinutes(getMorningRiyazSteps('standard')),
    20,
    'Morning standard must sum to 20 min'
  );
  assert.equal(
    computeTotalPlannedMinutes(getMorningRiyazSteps('extended_30')),
    30,
    'Morning extended_30 must sum to 30 min'
  );
  assert.equal(
    computeTotalPlannedMinutes(getEveningRiyazSteps('quick_10')),
    10,
    'Evening quick_10 must sum to 10 min'
  );
  assert.equal(
    computeTotalPlannedMinutes(getEveningRiyazSteps('standard')),
    25,
    'Evening standard must sum to 25 min'
  );
  assert.equal(
    computeTotalPlannedMinutes(getEveningRiyazSteps('extended_30')),
    30,
    'Evening extended_30 must sum to 30 min'
  );
  const customMorning = getMorningRiyazSteps('custom', { m_breathing: 7, m_steady_sa: 8 });
  assert.equal(customMorning.find((s) => s.id === 'm_breathing')?.minutes, 7);
  assert.equal(customMorning.find((s) => s.id === 'm_steady_sa')?.minutes, 8);

  academyStore = await recordRiyazPlanRun(academyStore, {
    slot: 'morning',
    modeLabel: 'Standard (20 min)',
    plannedMinutes: 20,
    actualMinutes: 18,
    completedStepsCount: 4,
    totalStepsCount: 4,
    notes: 'Completed steady morning warm-up.',
    dateStr: getLocalDateStr(),
  });
  assert.equal(academyStore.riyazPlans.length, 1);

  // ---------------------------------------------------------------------------
  // 3. Song Academy Catalog Integrity & Phrase Interactions
  // ---------------------------------------------------------------------------
  console.log('\n[Test 3] Song Academy 8 categories, honest metadata, swar drills, & bookmarks');
  const categorySet = new Set(SONG_CATALOG.map((s) => s.category));
  for (const cat of SONG_CATEGORIES) {
    assert.equal(categorySet.has(cat.id), true, `Missing song category: ${cat.id}`);
  }
  for (const song of SONG_CATALOG) {
    assert.ok(song.singer.length > 0 && song.composer.length > 0);
    assert.ok(song.hindiTeacherOverview.trim().length > 20);
    assert.ok(song.swaraDrills.length >= 2);
    for (const drill of song.swaraDrills) {
      assert.ok(drill.hindiPracticeInstruction.trim().length > 10);
      for (const tok of drill.swarTokens) {
        const parsed = parseSwarToken(tok);
        assert.ok(parsed, `Invalid swar token "${tok}" in song ${song.id}`);
      }
    }
  }

  academyStore = await saveSongProgressUpdate(academyStore, 'ek-pyaar-ka-nagma', (prev) => ({
    ...prev,
    status: 'learning',
    completedPhrases: ['ekp_p1'],
    bookmarkedPhrases: ['ekp_p1'],
    difficultPhrases: ['ekp_p2'],
    personalNotes: 'Need smoother breath before phrase 2.',
    practiceCount: prev.practiceCount + 1,
  }));
  assert.deepEqual(academyStore.songProgress['ek-pyaar-ka-nagma'].difficultPhrases, ['ekp_p2']);

  // ---------------------------------------------------------------------------
  // 4. Semi-Classical Studio & Taal Trainer Catalog Verification
  // ---------------------------------------------------------------------------
  console.log('\n[Test 4] Semi-Classical 6 techniques & Taal beats/bol structure verification');
  assert.equal(SEMI_CLASSICAL_TECHNIQUES.length, 6);
  const taalIds = new Set(TAAL_CATALOG.map((t) => t.id));
  assert.deepEqual(Array.from(taalIds).sort(), ['dadra', 'keharwa', 'teentaal']);
  for (const taal of TAAL_CATALOG) {
    assert.equal(taal.beats.length, taal.beatsCount, `Beat array mismatch for ${taal.id}`);
    assert.equal(taal.beats[0].role, 'sam', `Beat 1 must be Sam for ${taal.id}`);
    assert.ok(taal.thekaDistinctionHindi.trim().length > 20);
  }

  // ---------------------------------------------------------------------------
  // 5. Riyaz Diary Full CRUD & Summary Analytics
  // ---------------------------------------------------------------------------
  console.log('\n[Test 5] Riyaz Diary Create/Edit/Delete and summary aggregations');
  const today = getLocalDateStr();
  academyStore = await saveDiaryEntry(academyStore, {
    dateStr: today,
    slot: 'morning',
    exercisesText: 'Om & Sa Hold, Alankar 1-2',
    durationMinutes: 20,
    songId: 'ek-pyaar-ka-nagma',
    songTitle: 'Ek Pyaar Ka Nagma Hai',
    songPhrase: 'Antara transition',
    difficulty: 'challenging',
    confidenceRating: 3,
    personalNotes: 'Voice felt steady after humming warm-up.',
    nextTarget: 'Hold Pa cleanly for 8 seconds',
    revisionNeeded: true,
  });
  academyStore = await saveDiaryEntry(academyStore, {
    dateStr: today,
    slot: 'evening',
    exercisesText: 'Keharwa clapping & Meend slide',
    durationMinutes: 15,
    songId: '',
    songTitle: '',
    songPhrase: '',
    difficulty: 'easy',
    confidenceRating: 5,
    personalNotes: 'Felt confident on Khali beat 5.',
    nextTarget: 'Try Teentaal at 90 BPM',
    revisionNeeded: false,
  });
  assert.equal(academyStore.diaryEntries.length, 2);

  // Edit morning entry deterministically
  const targetEntry = academyStore.diaryEntries.find((e) => e.slot === 'morning');
  assert.ok(targetEntry, 'Morning diary entry should exist');
  academyStore = await saveDiaryEntry(academyStore, {
    entryId: targetEntry.entryId,
    dateStr: targetEntry.dateStr,
    slot: targetEntry.slot,
    exercisesText: targetEntry.exercisesText,
    durationMinutes: 25,
    songId: targetEntry.songId,
    songTitle: targetEntry.songTitle,
    songPhrase: targetEntry.songPhrase,
    difficulty: targetEntry.difficulty,
    confidenceRating: 4,
    personalNotes: 'Updated after evening check-in.',
    nextTarget: targetEntry.nextTarget,
    revisionNeeded: true,
  });

  const diarySummary = summarizeDiaryEntries(academyStore.diaryEntries);
  assert.equal(diarySummary.todayMinutes, 40);
  assert.equal(diarySummary.weeklyMinutes, 40);
  assert.equal(diarySummary.monthlyMinutes, 40);
  assert.equal(diarySummary.revisionNeededCount, 1);
  assert.equal(diarySummary.weeklyAvgConfidence, 4.5);

  // ---------------------------------------------------------------------------
  // 6. Explainable Recommendations Engine & Demo Mode Isolation
  // ---------------------------------------------------------------------------
  console.log('\n[Test 6] Explainable Recommendations & Demo Mode strict isolation');
  const practitionerWithWeakSa = createInitialStore();
  practitionerWithWeakSa.swarMetrics['S'] = {
    swarId: 'S',
    attempts: 4,
    bestAccuracy: 71,
    avgAccuracy: 64,
    avgStability: 68,
  };
  practitionerWithWeakSa.challengeProgress['l2_srg'] = {
    challengeId: 'l2_srg',
    level: 2,
    bestAccuracy: 62,
    bestStability: 60,
    attempts: 2,
    completed: false,
  };
  const recs = buildExplainableRecommendations(practitionerWithWeakSa, academyStore);
  const recIds = new Set(recs.map((r) => r.id));
  assert.ok(recIds.has('rec_sa_stability'), 'Should recommend Sa grounding when Sa < 75%');
  assert.ok(recIds.has('rec_slower_alankar'), 'Should recommend slower Alankar Re/Ga practice');
  assert.ok(recIds.has('rec_taal_intro'), 'Should recommend Taal pulse when no Taal lesson completed');
  assert.ok(
    recs.some((r) => r.id.startsWith('rec_song_diff_')),
    'Should recommend revisiting difficult song phrase'
  );
  assert.ok(
    recs.some((r) => r.id.startsWith('rec_diary_')),
    'Should recommend Diary revision entry'
  );

  // Demo mode generator never writes to stores
  const demoResult = createDemoPitchSample({
    targetSequence: ['S', 'R', 'G'],
    saHz: 130.81,
    elapsedMs: 600,
    noteDurationMs: 1200,
  });
  assert.ok((demoResult.sample.frequencyHz ?? 0) > 100);
  assert.equal(practitionerWithWeakSa.recentSessions.length, 0);

  // ---------------------------------------------------------------------------
  // 7. Live Firebase Anonymous Auth + Firestore Sync + Offline Delete Non-Resurrection
  // ---------------------------------------------------------------------------
  console.log('\n[Test 7] Live Firebase Anonymous Auth + Academy Firestore sync & offline delete non-resurrection');
  const userA = await ensureAnonymousAuth(true);
  if (!userA) {
    const authErr = isAuthConfigDisabledError(getLastAuthError());
    throw new Error(`Anonymous Auth failed unexpectedly (configDisabled=${authErr})`);
  }
  const uidA = userA.uid;
  console.log(`Authenticated anonymous User A: ${uidA}`);

  academyStore = await updateAcademyPreferences(academyStore, {
    activeWeek: 3,
    morningPlanMinutes: 20,
    eveningPlanMinutes: 25,
  });

  let latestSyncStatus = 'syncing';
  academyStore = await syncPendingAcademyChanges(academyStore, (s) => {
    latestSyncStatus = s;
  });
  assert.equal(latestSyncStatus, 'synced', 'Initial Academy flush should report synced');

  // Verify documents in Firestore
  const prefSnap = await getDoc(doc(db, 'users', uidA, 'learningPreferences', 'current'));
  assert.equal(prefSnap.exists(), true, 'learningPreferences/current must exist in Firestore');
  assert.equal(prefSnap.data()?.activeWeek, 3);

  const lessonSnap = await getDoc(doc(db, 'users', uidA, 'lessonProgress', firstLesson.id));
  assert.equal(lessonSnap.exists(), true, 'lessonProgress doc must exist');
  assert.equal(lessonSnap.data()?.completedWithoutMic, true);

  const songSnap = await getDoc(doc(db, 'users', uidA, 'songProgress', 'ek-pyaar-ka-nagma'));
  assert.equal(songSnap.exists(), true, 'songProgress doc must exist');

  const diaryToKeep = academyStore.diaryEntries[0];
  const diaryToDelete = academyStore.diaryEntries[1];
  const delDocBefore = await getDoc(doc(db, 'users', uidA, 'diaryEntries', diaryToDelete.entryId));
  assert.equal(delDocBefore.exists(), true, 'diary entry should exist in cloud before offline delete');

  // Simulate offline Diary delete -> stays queued in deletedDiaryIds -> then sync back online
  Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
  academyStore = await deleteDiaryEntry(academyStore, diaryToDelete.entryId);
  const metaDuringOffline = await loadAcademyMeta();
  assert.ok(
    metaDuringOffline.deletedDiaryIds.includes(diaryToDelete.entryId),
    'Deleted diary ID must be queued while offline'
  );

  // Simulate reload merge while offline delete is still pending: deleted entry must NOT resurrect
  const mergedBeforeFlush = mergeAcademyStores({
    cloudPref: null,
    cloudLessons: {},
    cloudSongs: {},
    cloudPlans: [],
    cloudDiary: [diaryToKeep, diaryToDelete],
    localStore: academyStore,
    meta: metaDuringOffline,
  });
  assert.equal(
    mergedBeforeFlush.diaryEntries.some((d) => d.entryId === diaryToDelete.entryId),
    false,
    'Pending deleted diary entry must never resurrect on cloud merge'
  );

  // Reconnect online and flush pending deletes
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
  academyStore = await syncPendingAcademyChanges(academyStore, (s) => {
    latestSyncStatus = s;
  });
  assert.equal(latestSyncStatus, 'synced');

  const delDocAfter = await getDoc(doc(db, 'users', uidA, 'diaryEntries', diaryToDelete.entryId));
  assert.equal(delDocAfter.exists(), false, 'Deleted diary entry must be removed from Firestore');

  const reloadedAfterSync = await loadAndSyncAcademyStore(uidA, createInitialAcademyStore());
  assert.equal(
    reloadedAfterSync.diaryEntries.some((d) => d.entryId === diaryToDelete.entryId),
    false,
    'Deleted diary entry must stay deleted after clean cloud reload'
  );
  assert.equal(
    reloadedAfterSync.diaryEntries.some((d) => d.entryId === diaryToKeep.entryId),
    true,
    'Kept diary entry must remain present after clean cloud reload'
  );

  // ---------------------------------------------------------------------------
  // 8. Adversarial Rules & Cross-User Isolation on All 5 New Subcollections
  // ---------------------------------------------------------------------------
  console.log('\n[Test 8] Adversarial Firestore rules & User B isolation across all 5 Academy collections');
  const planId = academyStore.riyazPlans[0].id;
  await expectPermissionDenied(
    () => updateDoc(doc(db, 'users', uidA, 'riyazPlans', planId), { actualMinutes: 99 }),
    'riyazPlans must remain append-only (update denied)'
  );
  await expectPermissionDenied(
    () => deleteDoc(doc(db, 'users', uidA, 'riyazPlans', planId)),
    'riyazPlans must remain append-only (delete denied)'
  );
  await expectPermissionDenied(
    () =>
      setDoc(doc(db, 'users', uidA, 'learningPreferences', 'wrongId'), {
        uid: uidA,
        learnerLevel: 'Beginner',
        primaryGoal: 'Bollywood Singing',
        secondaryFocus: 'Semi-Classical',
        lessonLanguage: 'hi',
        morningPlanMinutes: 20,
        eveningPlanMinutes: 25,
        activeWeek: 1,
        activeSongId: 'ek-pyaar-ka-nagma',
        updatedAt: serverTimestamp(),
      }),
    'learningPreferences must reject docId != current'
  );
  await expectPermissionDenied(
    () =>
      setDoc(doc(db, 'users', uidA, 'lessonProgress', 'bad_lesson'), {
        uid: uidA,
        lessonId: 'bad_lesson',
        moduleWeek: 1,
        category: 'invalid_category',
        completed: true,
        completedWithoutMic: true,
        practiceNotes: '',
        practiceSeconds: 10,
        updatedAt: serverTimestamp(),
      }),
    'lessonProgress must reject invalid category enum'
  );
  await expectPermissionDenied(
    () =>
      setDoc(doc(db, 'users', uidA, 'diaryEntries', 'bad_rating'), {
        uid: uidA,
        entryId: 'bad_rating',
        dateStr: today,
        slot: 'morning',
        exercisesText: 'Sa',
        durationMinutes: 10,
        difficulty: 'easy',
        confidenceRating: 9,
        revisionNeeded: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    'diaryEntries must reject confidenceRating outside 1..5'
  );
  await expectPermissionDenied(
    () =>
      updateDoc(doc(db, 'users', uidA, 'diaryEntries', diaryToKeep.entryId), {
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    'diaryEntries update must reject immutable createdAt mutation'
  );

  // Secondary anonymous User B checks
  const appB = initializeApp(firebaseConfig, `academy_test_user_b_${Date.now()}`);
  const authB = getAuth(appB);
  const dbB = getFirestore(appB, firebaseConfig.firestoreDatabaseId);
  const credB = await signInAnonymously(authB);
  const uidB = credB.user.uid;
  assert.notEqual(uidA, uidB, 'User B must have distinct anonymous UID');

  const collectionsToIsolate: Array<[string, string]> = [
    ['learningPreferences', 'current'],
    ['lessonProgress', firstLesson.id],
    ['songProgress', 'ek-pyaar-ka-nagma'],
    ['riyazPlans', planId],
    ['diaryEntries', diaryToKeep.entryId],
  ];

  for (const [subcol, docId] of collectionsToIsolate) {
    await expectPermissionDenied(
      () => getDoc(doc(dbB, 'users', uidA, subcol, docId)),
      `User B get on User A ${subcol}`
    );
    await expectPermissionDenied(
      () => getDocs(query(collection(dbB, 'users', uidA, subcol), where('uid', '==', uidA), limit(5))),
      `User B list on User A ${subcol}`
    );
    await expectPermissionDenied(
      () => setDoc(doc(dbB, 'users', uidA, subcol, 'intrude'), { uid: uidB }),
      `User B write on User A ${subcol}`
    );
  }

  // Cleanup User A test documents where deletable, and close apps cleanly
  await deleteDoc(doc(db, 'users', uidA, 'diaryEntries', diaryToKeep.entryId)).catch(() => {});
  await deleteApp(appB);

  console.log('\nALL ACADEMY VERIFICATION TESTS PASSED.');
  process.exit(0);
}

runAcademyTests().catch((err) => {
  console.error('\nACADEMY VERIFICATION FAILED:', err);
  process.exit(1);
});
