import { ExamAttempt, StudyPlanTarget, Room } from '../types';

const STORAGE_KEYS = {
  HISTORY: 'tnpsc_exam_history_v1',
  TARGETS: 'tnpsc_study_targets_v1',
  STARRED: 'tnpsc_starred_oneliners_v1',
  CUSTOM_ROOMS: 'tnpsc_custom_rooms_v1',
};

const DEFAULT_TARGETS: StudyPlanTarget = {
  dailyQuestionTarget: 100,
  completedQuestionsToday: 0,
  weeklyTestsTarget: 5,
  completedTestsThisWeek: 0,
  targetExam: 'Group 4',
  targetExamDate: '2026-12-15',
  streakDays: 3,
  lastActiveDate: new Date().toISOString().split('T')[0],
  masteredTopics: [],
  focusTopics: ['Unit 8: Tamil Society & Heritage', 'Percentages', 'இலக்கியமும் கவிஞர்களும்'],
};

export const getExamHistory = (): ExamAttempt[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.HISTORY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Error loading history', e);
    return [];
  }
};

export const saveExamAttempt = (attempt: ExamAttempt): void => {
  try {
    const current = getExamHistory();
    const updated = [attempt, ...current];
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(updated));

    // Also update today's progress & streak
    updateDailyProgress(attempt.totalQuestions, true, attempt.topicBreakdown);
  } catch (e) {
    console.error('Error saving attempt', e);
  }
};

export const clearExamHistory = (): void => {
  localStorage.removeItem(STORAGE_KEYS.HISTORY);
};

export const getStudyTargets = (): StudyPlanTarget => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.TARGETS);
    if (!data) return DEFAULT_TARGETS;
    const parsed: StudyPlanTarget = JSON.parse(data);
    const today = new Date().toISOString().split('T')[0];

    // Reset daily count if date has changed
    if (parsed.lastActiveDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      const isConsecutive = parsed.lastActiveDate === yesterday;
      parsed.streakDays = isConsecutive ? parsed.streakDays + 1 : 1;
      parsed.completedQuestionsToday = 0;
      parsed.lastActiveDate = today;
      saveStudyTargets(parsed);
    }
    return parsed;
  } catch (e) {
    return DEFAULT_TARGETS;
  }
};

export const saveStudyTargets = (targets: StudyPlanTarget): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.TARGETS, JSON.stringify(targets));
  } catch (e) {
    console.error('Error saving targets', e);
  }
};

export const updateDailyProgress = (
  questionsAnswered: number,
  testCompleted: boolean,
  topicBreakdown?: { topic: string; needsFocus: boolean; accuracy: number }[]
): void => {
  const targets = getStudyTargets();
  targets.completedQuestionsToday += questionsAnswered;
  if (testCompleted) {
    targets.completedTestsThisWeek += 1;
  }

  // Update focus topics from breakdown
  if (topicBreakdown) {
    const newFocus = new Set(targets.focusTopics);
    const newMastered = new Set(targets.masteredTopics);

    topicBreakdown.forEach((t) => {
      if (t.needsFocus || t.accuracy < 60) {
        newFocus.add(t.topic);
        newMastered.delete(t.topic);
      } else if (t.accuracy >= 80) {
        newMastered.add(t.topic);
        newFocus.delete(t.topic);
      }
    });

    targets.focusTopics = Array.from(newFocus);
    targets.masteredTopics = Array.from(newMastered);
  }

  saveStudyTargets(targets);
};

export const getStarredOneLiners = (): string[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.STARRED);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
};

export const toggleStarOneLiner = (id: string): string[] => {
  const current = getStarredOneLiners();
  const index = current.indexOf(id);
  let updated: string[];
  if (index > -1) {
    updated = current.filter((x) => x !== id);
  } else {
    updated = [...current, id];
  }
  localStorage.setItem(STORAGE_KEYS.STARRED, JSON.stringify(updated));
  return updated;
};

export const getCustomRooms = (): Room[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.CUSTOM_ROOMS);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
};

export const saveCustomRoom = (room: Room): void => {
  try {
    const rooms = getCustomRooms();
    localStorage.setItem(STORAGE_KEYS.CUSTOM_ROOMS, JSON.stringify([room, ...rooms]));
  } catch (e) {
    console.error('Error saving custom room', e);
  }
};

export const getWeakTopicsFromHistory = (): { topic: string; total: number; correct: number; accuracy: number }[] => {
  const history = getExamHistory();
  const map: { [topic: string]: { total: number; correct: number } } = {};

  history.forEach((h) => {
    h.topicBreakdown?.forEach((t) => {
      if (!map[t.topic]) {
        map[t.topic] = { total: 0, correct: 0 };
      }
      map[t.topic].total += t.total;
      map[t.topic].correct += t.correct;
    });
  });

  return Object.entries(map)
    .map(([topic, stats]) => ({
      topic,
      total: stats.total,
      correct: stats.correct,
      accuracy: Math.round((stats.correct / (stats.total || 1)) * 100),
    }))
    .filter((item) => item.total >= 3)
    .sort((a, b) => a.accuracy - b.accuracy);
};
