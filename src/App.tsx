import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { AlertTriangle, Cloud, CloudOff, Mic, RefreshCw } from 'lucide-react';
import { AcademyHome } from './components/AcademyHome';
import { DailyRiyazHub, DailyRiyazSubTab } from './components/DailyRiyazHub';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LearningPathView } from './components/LearningPathView';
import { MyProgressSubTab, MyProgressView } from './components/MyProgressView';
import { SongAcademyView } from './components/SongAcademyView';
import { VoiceOnboarding } from './components/VoiceOnboarding';
import {
  ChallengeEvaluation,
  RIYAZ_CHALLENGES,
  RiyazChallenge,
} from './curriculum/riyazCurriculum';
import {
  auth,
  ensureAnonymousAuth,
  getLastAuthError,
  isAuthConfigDisabledError,
  isOfflineOrNetworkError,
} from './lib/firebase';
import {
  AcademyStore,
  DiaryEntryRecord,
  LearningPreferencesRecord,
  RiyazPlanRunRecord,
  SongProgressRecord,
  deleteDiaryEntry,
  loadAndSyncAcademyStore,
  loadDurableAcademyStore,
  loadLocalAcademyStore,
  recordRiyazPlanRun,
  saveDiaryEntry,
  saveLessonProgress,
  saveSongProgressUpdate,
  subscribeToAcademyCrossTab,
  syncPendingAcademyChanges,
  updateAcademyPreferences,
} from './services/academyService';
import { subscribeToCrossTabUpdates } from './services/offlineSyncStore';
import {
  PractitionerStore,
  SyncStatus,
  TAB_INSTANCE_ID,
  loadAndSyncFirestoreStore,
  loadDurableLocalStore,
  loadLocalStore,
  mergeRemoteProfileUpdate,
  recordCompletedAttempt,
  saveProfileUpdate,
  subscribeToCloudProfile,
  syncPendingChanges,
} from './services/progressService';
import { RecommendationTarget } from './services/recommendationEngine';

type PrimaryView =
  | 'onboarding'
  | 'home'
  | 'daily_riyaz'
  | 'learn_songs'
  | 'learning_path'
  | 'my_progress';

function combineSyncStatus(a: SyncStatus, b: SyncStatus): SyncStatus {
  if (a === 'offline' || b === 'offline') return 'offline';
  if (a === 'sync_failed' || b === 'sync_failed') return 'sync_failed';
  if (a === 'syncing' || b === 'syncing') return 'syncing';
  return 'synced';
}

function AppContent() {
  const [store, setStore] = useState<PractitionerStore>(() => loadLocalStore());
  const storeRef = useRef(store);
  storeRef.current = store;

  const [academyStore, setAcademyStore] = useState<AcademyStore>(() => loadLocalAcademyStore());
  const academyStoreRef = useRef(academyStore);
  academyStoreRef.current = academyStore;

  const [activeView, setActiveView] = useState<PrimaryView>(() => {
    const initial = loadLocalStore();
    return initial.profile.onboardingComplete ? 'home' : 'onboarding';
  });

  const [dailyRiyazSubTab, setDailyRiyazSubTab] = useState<DailyRiyazSubTab>('planner');
  const [myProgressSubTab, setMyProgressSubTab] = useState<MyProgressSubTab>('analytics');
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>(RIYAZ_CHALLENGES[0].id);
  const [selectedTaalId, setSelectedTaalId] = useState<'dadra' | 'keharwa' | 'teentaal'>('keharwa');
  const [selectedWeek, setSelectedWeek] = useState<number>(
    () => loadLocalAcademyStore().preferences.activeWeek || 1
  );
  const [selectedSongId, setSelectedSongId] = useState<string>(
    () => loadLocalAcademyStore().preferences.activeSongId || 'ek-pyaar-ka-nagma'
  );

  const initialOnline = typeof navigator !== 'undefined' && navigator.onLine === false ? false : true;
  const [practitionerSyncStatus, setPractitionerSyncStatus] = useState<SyncStatus>(
    initialOnline ? 'syncing' : 'offline'
  );
  const [academySyncStatus, setAcademySyncStatus] = useState<SyncStatus>(
    initialOnline ? 'syncing' : 'offline'
  );

  const syncStatus = combineSyncStatus(practitionerSyncStatus, academySyncStatus);

  // Silent Firebase Anonymous Authentication + durable local hydration + cross-tab & Firestore sync
  useEffect(() => {
    let mounted = true;
    let unsubscribeProfileSnapshot: (() => void) | null = null;

    // Hydrate both stores from durable IndexedDB mirrors on startup
    void (async () => {
      const [durablePractitioner, durableAcademy] = await Promise.all([
        loadDurableLocalStore(),
        loadDurableAcademyStore(),
      ]);
      if (!mounted) return;
      setStore(durablePractitioner);
      setAcademyStore(durableAcademy);
      setSelectedWeek(durableAcademy.preferences.activeWeek || 1);
      setSelectedSongId(durableAcademy.preferences.activeSongId || 'ek-pyaar-ka-nagma');
      if (durablePractitioner.profile.onboardingComplete) {
        setActiveView((prev) => (prev === 'onboarding' ? 'home' : prev));
      }
    })();

    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!mounted) return;
      if (unsubscribeProfileSnapshot) {
        unsubscribeProfileSnapshot();
        unsubscribeProfileSnapshot = null;
      }
      if (!firebaseUser) return;

      try {
        const [localPractitioner, localAcademy] = await Promise.all([
          loadDurableLocalStore(),
          loadDurableAcademyStore(),
        ]);
        if (!mounted) return;

        const [syncedPractitioner, syncedAcademy] = await Promise.all([
          loadAndSyncFirestoreStore(firebaseUser.uid, localPractitioner, (nextStatus) => {
            if (mounted) setPractitionerSyncStatus(nextStatus);
          }),
          loadAndSyncAcademyStore(firebaseUser.uid, localAcademy, (nextStatus) => {
            if (mounted) setAcademySyncStatus(nextStatus);
          }),
        ]);
        if (!mounted) return;

        setStore(syncedPractitioner);
        setAcademyStore(syncedAcademy);
        if (syncedPractitioner.profile.onboardingComplete) {
          setActiveView((prev) => (prev === 'onboarding' ? 'home' : prev));
        }

        unsubscribeProfileSnapshot = subscribeToCloudProfile(
          firebaseUser.uid,
          async (cloudProfile, cloudUpdatedAtMs) => {
            if (!mounted) return;
            const merged = await mergeRemoteProfileUpdate(
              storeRef.current,
              cloudProfile,
              cloudUpdatedAtMs
            );
            if (mounted) {
              setStore(merged);
            }
          }
        );
      } catch (err) {
        console.warn('Continuing in local Riyaz mode:', err);
        if (mounted) {
          const next = isOfflineOrNetworkError(err) ? 'offline' : 'sync_failed';
          setPractitionerSyncStatus(next);
          setAcademySyncStatus(next);
        }
      }
    });

    void (async () => {
      const user = await ensureAnonymousAuth();
      if (!mounted) return;
      if (!user) {
        const isOnline =
          typeof navigator !== 'undefined' && navigator.onLine === false ? false : true;
        const authErr = getLastAuthError();
        const status: SyncStatus =
          isOnline && isAuthConfigDisabledError(authErr) ? 'sync_failed' : 'offline';
        setPractitionerSyncStatus(status);
        setAcademySyncStatus(status);
      }
    })();

    const unsubscribeCrossTab = subscribeToCrossTabUpdates(TAB_INSTANCE_ID, () => {
      void loadDurableLocalStore().then((updated) => {
        if (mounted) setStore(updated);
      });
    });

    const unsubscribeAcademyCrossTab = subscribeToAcademyCrossTab(() => {
      void loadDurableAcademyStore().then((updated) => {
        if (mounted) setAcademyStore(updated);
      });
    });

    const flushBothStores = () => {
      void syncPendingChanges(storeRef.current, (nextStatus) => {
        if (mounted) setPractitionerSyncStatus(nextStatus);
      }).then((updated) => {
        if (mounted) setStore(updated);
      });
      void syncPendingAcademyChanges(academyStoreRef.current, (nextStatus) => {
        if (mounted) setAcademySyncStatus(nextStatus);
      }).then((updated) => {
        if (mounted) setAcademyStore(updated);
      });
    };

    const handleOnline = () => {
      if (!mounted) return;
      setPractitionerSyncStatus('syncing');
      setAcademySyncStatus('syncing');
      flushBothStores();
    };

    const handleOffline = () => {
      if (mounted) {
        setPractitionerSyncStatus('offline');
        setAcademySyncStatus('offline');
      }
    };

    const handleVisibilityChange = () => {
      if (!mounted || document.visibilityState !== 'visible') return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      flushBothStores();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      mounted = false;
      unsubscribeAuth();
      if (unsubscribeProfileSnapshot) unsubscribeProfileSnapshot();
      unsubscribeCrossTab();
      unsubscribeAcademyCrossTab();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const handleRetrySync = useCallback(() => {
    setPractitionerSyncStatus('syncing');
    setAcademySyncStatus('syncing');
    void syncPendingChanges(storeRef.current, setPractitionerSyncStatus).then((updated) => {
      setStore(updated);
    });
    void syncPendingAcademyChanges(academyStoreRef.current, setAcademySyncStatus).then((updated) => {
      setAcademyStore(updated);
    });
  }, []);

  const handleOnboardingComplete = useCallback(
    async (result: {
      recommendedSaHz: number;
      recommendedSaNote: string;
      vocalRegister: string;
      speechFundamentalHz: number;
      singingRangeMinHz: number;
      singingRangeMaxHz: number;
    }) => {
      const updated = await saveProfileUpdate(
        storeRef.current,
        {
          ...result,
          onboardingComplete: true,
        },
        setPractitionerSyncStatus
      );
      setStore(updated);
      setActiveView('home');
    },
    []
  );

  const handleSkipOnboarding = useCallback(async () => {
    const updated = await saveProfileUpdate(
      storeRef.current,
      {
        onboardingComplete: true,
      },
      setPractitionerSyncStatus
    );
    setStore(updated);
    setActiveView('home');
  }, []);

  const handleChangeSa = useCallback(async (saHz: number, saNote: string) => {
    const updated = await saveProfileUpdate(
      storeRef.current,
      {
        recommendedSaHz: saHz,
        recommendedSaNote: saNote,
      },
      setPractitionerSyncStatus
    );
    setStore(updated);
  }, []);

  const handleSelectRaga = useCallback(async (ragaId: string) => {
    const updated = await saveProfileUpdate(
      storeRef.current,
      {
        currentRagaId: ragaId,
      },
      setPractitionerSyncStatus
    );
    setStore(updated);
  }, []);

  const handleAttemptRecorded = useCallback(
    async (
      challenge: RiyazChallenge,
      evaluation: ChallengeEvaluation,
      durationSeconds: number
    ) => {
      const updated = await recordCompletedAttempt(
        storeRef.current,
        challenge,
        {
          durationSeconds,
          accuracyScore: evaluation.accuracyScore,
          stabilityScore: evaluation.stabilityScore,
          centsBias: evaluation.centsBias,
          passed: evaluation.passed,
        },
        setPractitionerSyncStatus
      );
      setStore(updated);
    },
    []
  );

  const handleUpdatePreferences = useCallback(
    async (patch: Partial<LearningPreferencesRecord>) => {
      const updated = await updateAcademyPreferences(
        academyStoreRef.current,
        patch,
        setAcademySyncStatus
      );
      setAcademyStore(updated);
    },
    []
  );

  const handleSaveLessonProgress = useCallback(
    async (input: {
      lessonId: string;
      moduleWeek: number;
      category: 'curriculum' | 'semi_classical' | 'taal';
      completed?: boolean;
      completedWithoutMic?: boolean;
      practiceNotes?: string;
      addedSeconds?: number;
    }) => {
      const updated = await saveLessonProgress(
        academyStoreRef.current,
        input,
        setAcademySyncStatus
      );
      setAcademyStore(updated);
    },
    []
  );

  const handleUpdateSongProgress = useCallback(
    async (songId: string, updater: (prev: SongProgressRecord) => SongProgressRecord) => {
      const updated = await saveSongProgressUpdate(
        academyStoreRef.current,
        songId,
        updater,
        setAcademySyncStatus
      );
      setAcademyStore(updated);
    },
    []
  );

  const handleRecordRiyazPlanRun = useCallback(
    async (input: Omit<RiyazPlanRunRecord, 'id' | 'createdAtIso'>) => {
      const updated = await recordRiyazPlanRun(
        academyStoreRef.current,
        input,
        setAcademySyncStatus
      );
      setAcademyStore(updated);
    },
    []
  );

  const handleSaveDiaryEntry = useCallback(
    async (
      input: Omit<DiaryEntryRecord, 'entryId' | 'createdAtIso' | 'updatedAtIso' | 'updatedAtMs'> & {
        entryId?: string;
      }
    ) => {
      const updated = await saveDiaryEntry(
        academyStoreRef.current,
        input,
        setAcademySyncStatus
      );
      setAcademyStore(updated);
    },
    []
  );

  const handleDeleteDiaryEntry = useCallback(async (entryId: string) => {
    const updated = await deleteDiaryEntry(
      academyStoreRef.current,
      entryId,
      setAcademySyncStatus
    );
    setAcademyStore(updated);
  }, []);

  const handleNavigateTarget = useCallback((target: RecommendationTarget) => {
    if (target.view === 'daily_riyaz') {
      setDailyRiyazSubTab(target.subTab);
      if (target.challengeId) setSelectedChallengeId(target.challengeId);
      if (target.taalId) setSelectedTaalId(target.taalId);
      setActiveView('daily_riyaz');
      return;
    }
    if (target.view === 'learning_path') {
      if (target.week) setSelectedWeek(target.week);
      setActiveView('learning_path');
      return;
    }
    if (target.view === 'learn_songs') {
      setSelectedSongId(target.songId);
      setActiveView('learn_songs');
      return;
    }
    if (target.view === 'my_progress') {
      setMyProgressSubTab(target.subTab);
      setActiveView('my_progress');
    }
  }, []);

  if (activeView === 'onboarding') {
    return (
      <VoiceOnboarding
        initialSaHz={store.profile.recommendedSaHz}
        initialSaNote={store.profile.recommendedSaNote}
        onComplete={handleOnboardingComplete}
        onSkipToStudio={handleSkipOnboarding}
      />
    );
  }

  const navItems: Array<{ id: Exclude<PrimaryView, 'onboarding'>; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'daily_riyaz', label: 'Daily Riyaz' },
    { id: 'learn_songs', label: 'Learn Songs' },
    { id: 'learning_path', label: 'Learning Path' },
    { id: 'my_progress', label: 'My Progress' },
  ];

  return (
    <div className="min-h-screen bg-[#111110] text-[#F4EFE6] flex flex-col">
      {/* 3-Zone Top Navigation Bar */}
      <header className="border-b border-[#F4EFE6]/10 bg-[#111110]/95 sticky top-0 z-30 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-6">
          {/* Zone 1: Brand Title */}
          <button
            type="button"
            onClick={() => setActiveView('home')}
            className="font-display text-2xl font-semibold tracking-tight text-[#F4EFE6] whitespace-nowrap shrink-0 cursor-pointer"
          >
            SvaraSadhana
          </button>

          {/* Zone 2: 5 Core Academy Sections */}
          <nav className="flex items-center gap-5 sm:gap-6 text-sm font-medium text-[#A9A192] overflow-x-auto no-scrollbar">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors cursor-pointer ${
                  activeView === item.id
                    ? 'text-[#F4EFE6] border-[#C8A253]'
                    : 'border-transparent hover:text-[#F4EFE6]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Calibrate Sa + Sync Status Indicator */}
          <div className="shrink-0 flex items-center gap-4 text-xs text-[#A9A192] whitespace-nowrap">
            <button
              type="button"
              onClick={() => setActiveView('onboarding')}
              title="Open Voice Onboarding & Sa Calibration"
              className="hidden md:inline-flex items-center gap-1.5 text-xs text-[#A9A192] hover:text-[#F4EFE6] border border-[#F4EFE6]/15 rounded-lg px-2.5 py-1.5 transition-colors cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5 text-[#C8A253]" />
              Sa: {store.profile.recommendedSaNote}
            </button>

            {syncStatus === 'synced' && (
              <span className="inline-flex items-center gap-1.5 text-[#A9A192]">
                <Cloud className="w-3.5 h-3.5 text-[#C8A253]" />
                <span className="hidden sm:inline">Synced</span>
              </span>
            )}
            {syncStatus === 'syncing' && (
              <span className="inline-flex items-center gap-1.5 text-[#C8A253]">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span className="hidden sm:inline">Syncing</span>
              </span>
            )}
            {syncStatus === 'offline' && (
              <span className="inline-flex items-center gap-1.5 text-amber-400/90">
                <CloudOff className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Offline</span>
              </span>
            )}
            {syncStatus === 'sync_failed' && (
              <button
                type="button"
                onClick={handleRetrySync}
                title="Cloud sync failed — click to retry (local practice saved)"
                className="inline-flex items-center gap-1.5 text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sync Failed</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {activeView === 'home' && (
          <AcademyHome
            practitionerStore={store}
            academyStore={academyStore}
            onNavigateTarget={handleNavigateTarget}
            onChangeSa={handleChangeSa}
            onRecalibrateVoice={() => setActiveView('onboarding')}
          />
        )}

        {activeView === 'daily_riyaz' && (
          <DailyRiyazHub
            saHz={store.profile.recommendedSaHz}
            saNote={store.profile.recommendedSaNote}
            unlockedLevel={store.profile.currentLevel}
            challengeProgress={store.challengeProgress}
            selectedChallengeId={selectedChallengeId}
            onSelectChallenge={setSelectedChallengeId}
            onAttemptRecorded={handleAttemptRecorded}
            academyStore={academyStore}
            activeSubTab={dailyRiyazSubTab}
            onChangeSubTab={setDailyRiyazSubTab}
            selectedTaalId={selectedTaalId}
            onUpdatePreferences={handleUpdatePreferences}
            onSaveLessonProgress={handleSaveLessonProgress}
            onRecordRiyazPlanRun={handleRecordRiyazPlanRun}
          />
        )}

        {activeView === 'learn_songs' && (
          <SongAcademyView
            saHz={store.profile.recommendedSaHz}
            saNote={store.profile.recommendedSaNote}
            initialSongId={selectedSongId}
            activeSongId={selectedSongId}
            songProgress={academyStore.songProgress}
            onSelectActiveSong={(songId) => {
              setSelectedSongId(songId);
              void handleUpdatePreferences({ activeSongId: songId });
            }}
            onUpdateSongProgress={handleUpdateSongProgress}
            onOpenTaalTrainer={(taalId) => {
              setSelectedTaalId(taalId);
              setDailyRiyazSubTab('taal');
              setActiveView('daily_riyaz');
            }}
          />
        )}

        {activeView === 'learning_path' && (
          <LearningPathView
            saHz={store.profile.recommendedSaHz}
            saNote={store.profile.recommendedSaNote}
            initialWeek={selectedWeek}
            lessonProgress={academyStore.lessonProgress}
            onUpdateLesson={handleSaveLessonProgress}
            onActiveWeekChange={(week) => {
              setSelectedWeek(week);
              void handleUpdatePreferences({ activeWeek: week });
            }}
            onNavigateTarget={handleNavigateTarget}
          />
        )}

        {activeView === 'my_progress' && (
          <MyProgressView
            practitionerStore={store}
            academyStore={academyStore}
            activeSubTab={myProgressSubTab}
            onChangeSubTab={setMyProgressSubTab}
            onSaveDiaryEntry={handleSaveDiaryEntry}
            onDeleteDiaryEntry={handleDeleteDiaryEntry}
            onSetCurrentRaga={handleSelectRaga}
            onPracticeChallenge={(challengeId) => {
              setSelectedChallengeId(challengeId);
              setDailyRiyazSubTab('pitch');
              setActiveView('daily_riyaz');
            }}
            onOpenLearningWeek={(week) => {
              setSelectedWeek(week);
              setActiveView('learning_path');
            }}
          />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
