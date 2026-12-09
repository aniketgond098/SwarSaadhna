import { ALL_CURRICULUM_LESSONS } from '../curriculum/academyCurriculum';
import { SONG_CATALOG } from '../curriculum/songCatalog';
import { TAAL_CATALOG } from '../curriculum/taalData';
import { AcademyStore } from './academyService';
import { PractitionerStore } from './progressService';

export type RecommendationTarget =
  | { view: 'learning_path'; week?: number; lessonId?: string }
  | { view: 'daily_riyaz'; subTab: 'planner' | 'pitch' | 'semi_classical' | 'taal'; challengeId?: string; taalId?: 'dadra' | 'keharwa' | 'teentaal' }
  | { view: 'learn_songs'; songId: string }
  | { view: 'my_progress'; subTab: 'diary' | 'analytics' | 'ragas' };

export interface LearningRecommendation {
  id: string;
  priority: number;
  categoryLabel: string;
  title: string;
  reasonEnglish: string;
  hindiCoachTip: string;
  actionLabel: string;
  target: RecommendationTarget;
}

/**
 * Deterministic, transparent coaching engine that generates explainable recommendations
 * purely from observed vocal telemetry, lesson completion, song flags, and diary notes.
 */
export function buildExplainableRecommendations(
  practitionerStore: PractitionerStore,
  academyStore: AcademyStore
): LearningRecommendation[] {
  const recommendations: LearningRecommendation[] = [];
  const { swarMetrics, challengeProgress } = practitionerStore;
  const { lessonProgress, songProgress, diaryEntries } = academyStore;

  // Rule 1: Sa pitch grounding needs revision if measured Sa accuracy < 75%
  const saMetric = swarMetrics['S'];
  if (saMetric && saMetric.attempts > 0 && saMetric.avgAccuracy < 75) {
    recommendations.push({
      id: 'rec_sa_stability',
      priority: 100,
      categoryLabel: 'Pitch Grounding',
      title: 'Stabilize Your Tonic Sa Against the Tanpura',
      reasonEnglish: `Your measured Sa average is ${saMetric.avgAccuracy}% across ${saMetric.attempts} attempt(s). Strengthening Sa improves every note above it.`,
      hindiCoachTip:
        'सा पक्का होने से बाकी सभी सुर अपने आप सधते हैं — आज 5 मिनट सिर्फ शांत सा का अभ्यास करें।',
      actionLabel: 'Practice Hold Sa',
      target: { view: 'daily_riyaz', subTab: 'pitch', challengeId: 'l1_sa' },
    });
  }

  // Rule 2: Struggling with scale transitions (Re/Ga < 75% or incomplete Level 2 after attempts)
  const reMetric = swarMetrics['R'];
  const gaMetric = swarMetrics['G'];
  const l2AttemptedIncomplete = ['l2_srg', 'l2_srgm'].some((cid) => {
    const p = challengeProgress[cid];
    return p && p.attempts > 0 && !p.completed;
  });
  if (
    l2AttemptedIncomplete ||
    (reMetric && reMetric.avgAccuracy < 75) ||
    (gaMetric && gaMetric.avgAccuracy < 75)
  ) {
    recommendations.push({
      id: 'rec_slower_alankar',
      priority: 90,
      categoryLabel: 'Swar Transitions',
      title: 'Slow Down Alankars on Sa–Re–Ga',
      reasonEnglish:
        'Lower transition accuracy on Re or Ga suggests rushing intervals. Practicing at slow tempo locks step spacing.',
      hindiCoachTip:
        'सुर बदलते समय जल्दबाज़ी न करें — "सा - रे - ग" को धीमी गति में अलग-अलग सुनकर जोड़ें।',
      actionLabel: 'Practice Slow Alankar',
      target: { view: 'daily_riyaz', subTab: 'pitch', challengeId: 'l2_srg' },
    });
  }

  // Rule 3: No rhythm/Taal lessons completed yet
  const completedTaalLessons = TAAL_CATALOG.some((t) => lessonProgress[t.lessonId]?.completed);
  const completedWeek4Taal = ['w4_matra_beat', 'w4_dadra_6', 'w4_keharwa_8'].some(
    (id) => lessonProgress[id]?.completed
  );
  if (!completedTaalLessons && !completedWeek4Taal) {
    recommendations.push({
      id: 'rec_taal_intro',
      priority: 80,
      categoryLabel: 'Rhythm Foundation',
      title: 'Start Dadra (6 Beats) or Keharwa (8 Beats)',
      reasonEnglish:
        'You have not logged any rhythm/Taal practice yet. Over 80% of beginner Bollywood songs follow Dadra or Keharwa.',
      hindiCoachTip:
        'गाने में समय और लय साधने के लिए आज 3 मिनट कहरवा या दादरा ताल के साथ ताली बजाकर अभ्यास करें।',
      actionLabel: 'Open Taal Trainer',
      target: { view: 'daily_riyaz', subTab: 'taal', taalId: 'keharwa' },
    });
  }

  // Rule 4: Song phrase flagged as difficult
  const songWithDifficult = Object.values(songProgress).find(
    (sp) => sp.difficultPhrases && sp.difficultPhrases.length > 0
  );
  if (songWithDifficult) {
    const songMeta = SONG_CATALOG.find((s) => s.id === songWithDifficult.songId);
    if (songMeta) {
      recommendations.push({
        id: `rec_song_diff_${songMeta.id}`,
        priority: 85,
        categoryLabel: 'Song Revision',
        title: `Revisit Difficult Phrase in "${songMeta.title}"`,
        reasonEnglish: `You marked ${songWithDifficult.difficultPhrases.length} phrase(s) as difficult in ${songMeta.title}. Slow isolated drills resolve sticky turns.`,
        hindiCoachTip:
          'मुश्किल पंक्ति को पूरी गति से गाने के बजाय 60% धीमी चाल में पहले सरगम, फिर आकार में गाएं।',
        actionLabel: 'Open Song Drill',
        target: { view: 'learn_songs', songId: songMeta.id },
      });
    }
  }

  // Rule 5: Diary revision reminder
  const pendingRevisionDiary = diaryEntries.find((d) => d.revisionNeeded);
  if (pendingRevisionDiary) {
    recommendations.push({
      id: `rec_diary_${pendingRevisionDiary.entryId}`,
      priority: 75,
      categoryLabel: 'Diary Reminder',
      title: pendingRevisionDiary.nextTarget || 'Complete Marked Diary Revision',
      reasonEnglish: `From your ${pendingRevisionDiary.dateStr} Riyaz Diary entry (${pendingRevisionDiary.exercisesText || pendingRevisionDiary.songTitle || 'recent practice'}).`,
      hindiCoachTip:
        'पिछले रियाज़ के नोट्स में आपने इसे दोहराने के लिए चुना था — आज 5 मिनट इस पर दें।',
      actionLabel: 'Review in Diary',
      target: { view: 'my_progress', subTab: 'diary' },
    });
  }

  // Rule 6: Next incomplete lesson in the 12-week curriculum (always present if curriculum isn't 100% done)
  const nextCurriculumLesson = ALL_CURRICULUM_LESSONS.find(
    (l) => !lessonProgress[l.id]?.completed
  );
  if (nextCurriculumLesson) {
    recommendations.push({
      id: `rec_next_lesson_${nextCurriculumLesson.id}`,
      priority: 70,
      categoryLabel: `Week ${nextCurriculumLesson.week} Curriculum`,
      title: `Continue: ${nextCurriculumLesson.title}`,
      reasonEnglish: nextCurriculumLesson.objective,
      hindiCoachTip: nextCurriculumLesson.hindiGuidedTip,
      actionLabel: `Open Week ${nextCurriculumLesson.week}`,
      target: {
        view: 'learning_path',
        week: nextCurriculumLesson.week,
        lessonId: nextCurriculumLesson.id,
      },
    });
  }

  // Rule 7: Suggest a guided Morning or Evening Riyaz routine if none logged today
  const todayStr = new Date().toISOString().slice(0, 10);
  const practicedToday = academyStore.riyazPlans.some((r) => r.dateStr === todayStr);
  if (!practicedToday) {
    const hour = new Date().getHours();
    const isMorning = hour < 15;
    recommendations.push({
      id: 'rec_daily_routine',
      priority: 65,
      categoryLabel: 'Daily Structure',
      title: isMorning
        ? `Run Today's ${academyStore.preferences.morningPlanMinutes}-Min Morning Riyaz`
        : `Run Today's ${academyStore.preferences.eveningPlanMinutes}-Min Evening Riyaz`,
      reasonEnglish: isMorning
        ? 'No guided session logged today yet. Morning Riyaz warms up breath, humming, steady Sa, and clean vowels.'
        : 'No guided session logged today yet. Evening Riyaz connects Alankars, Taal, Meend/Murki, and song phrases.',
      hindiCoachTip: isMorning
        ? 'सुबह का 15–20 मिनट का शांत रियाज़ पूरे दिन आवाज़ को खुला और सुरीला रखता है।'
        : 'शाम को अलंकार, ताल और बॉलीवुड गाने का अभ्यास करने से गायकी में निखार आता है।',
      actionLabel: isMorning ? 'Start Morning Riyaz' : 'Start Evening Riyaz',
      target: { view: 'daily_riyaz', subTab: 'planner' },
    });
  }

  return recommendations.sort((a, b) => b.priority - a.priority);
}
