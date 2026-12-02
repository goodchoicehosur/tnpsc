import React, { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { RoomsPage } from './pages/RoomsPage';
import { ExamEnginePage } from './pages/ExamEnginePage';
import { ExamResultPage } from './pages/ExamResultPage';
import { ExamHistoryPage } from './pages/ExamHistoryPage';
import { StudyPlanPage } from './pages/StudyPlanPage';
import { LearningVaultPage } from './pages/LearningVaultPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

import questionsRaw from './data/questions.json';
import oneLinersRaw from './data/one_liners.json';
import {
  Question,
  OneLiner,
  Room,
  ExamAttempt,
  StudyPlanTarget,
  AuthUser,
  AdminExamAttempt,
} from './types';
import { authApi, getStoredToken, setStoredToken, userDataApi } from './utils/api';

const baseQuestions: Question[] = questionsRaw as Question[];
const allOneLiners: OneLiner[] = oneLinersRaw as OneLiner[];

const createDefaultTargets = (): StudyPlanTarget => ({
  dailyQuestionTarget: 100,
  completedQuestionsToday: 0,
  weeklyTestsTarget: 5,
  completedTestsThisWeek: 0,
  targetExam: 'Group 4',
  targetExamDate: '2026-12-15',
  streakDays: 1,
  lastActiveDate: new Date().toISOString().split('T')[0],
  masteredTopics: [],
  focusTopics: ['Unit 8: Tamil Society & Heritage', 'Percentages', 'இலக்கியமும் கவிஞர்களும்'],
});

const computeWeakTopics = (attempts: ExamAttempt[]) => {
  const map: { [topic: string]: { total: number; correct: number } } = {};
  attempts.forEach((h) => {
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

export const App: React.FC = () => {
  const [authChecking, setAuthChecking] = useState<boolean>(true);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);

  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [currentResultAttempt, setCurrentResultAttempt] = useState<AdminExamAttempt | null>(null);
  const [resultReturnTab, setResultReturnTab] = useState<'history' | 'admin'>('history');

  // Dynamic bank & rooms (base JSON + admin uploaded PDFs)
  const [allQuestions, setAllQuestions] = useState<Question[]>(baseQuestions);
  const [sharedRooms, setSharedRooms] = useState<Room[]>([]);

  // Per-user storage state synced with backend
  const [history, setHistory] = useState<ExamAttempt[]>([]);
  const [studyTargets, setStudyTargets] = useState<StudyPlanTarget>(createDefaultTargets());
  const [starredIds, setStarredIds] = useState<string[]>([]);
  const [customRooms, setCustomRooms] = useState<Room[]>([]);
  const [weakTopics, setWeakTopics] = useState<
    { topic: string; total: number; correct: number; accuracy: number }[]
  >([]);

  const refreshExtraQuestions = useCallback(async () => {
    try {
      const extra = await userDataApi.getExtraQuestions();
      const map = new Map<string, Question>();
      for (const q of extra.questions) {
        map.set(q.id, q);
      }
      for (const q of baseQuestions) {
        if (!map.has(q.id)) {
          map.set(q.id, q);
        }
      }
      setAllQuestions(Array.from(map.values()));
      setSharedRooms(extra.sharedRooms || []);
    } catch (e) {
      console.error('Failed to load extra questions', e);
    }
  }, []);

  const loadAuthenticatedWorkspace = useCallback(async () => {
    const [userData] = await Promise.all([userDataApi.getAll(), refreshExtraQuestions()]);
    const loadedHistory = userData.history || [];
    setHistory(loadedHistory);
    setWeakTopics(computeWeakTopics(loadedHistory));

    const loadedTargets = userData.studyTargets || createDefaultTargets();
    const today = new Date().toISOString().split('T')[0];
    if (loadedTargets.lastActiveDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      const isConsecutive = loadedTargets.lastActiveDate === yesterday;
      const updatedTargets: StudyPlanTarget = {
        ...loadedTargets,
        streakDays: isConsecutive ? loadedTargets.streakDays + 1 : 1,
        completedQuestionsToday: 0,
        lastActiveDate: today,
      };
      setStudyTargets(updatedTargets);
      userDataApi.saveTargets(updatedTargets).catch(() => {});
    } else {
      setStudyTargets(loadedTargets);
    }

    setStarredIds(userData.starredIds || []);
    setCustomRooms(userData.customRooms || []);
  }, [refreshExtraQuestions]);

  useEffect(() => {
    const initAuth = async () => {
      const token = getStoredToken();
      if (!token) {
        setAuthChecking(false);
        return;
      }
      try {
        const res = await authApi.me();
        setCurrentUser(res.user);
        await loadAuthenticatedWorkspace();
      } catch {
        setStoredToken(null);
        setCurrentUser(null);
      } finally {
        setAuthChecking(false);
      }
    };
    initAuth();
  }, [loadAuthenticatedWorkspace]);

  const handleAuthSuccess = async (user: AuthUser) => {
    setCurrentUser(user);
    setCurrentTab('dashboard');
    await loadAuthenticatedWorkspace();
  };

  const handleLogout = async () => {
    await authApi.logout();
    setCurrentUser(null);
    setHistory([]);
    setCustomRooms([]);
    setStarredIds([]);
    setCurrentResultAttempt(null);
    setActiveRoom(null);
    setCurrentTab('dashboard');
  };

  const shuffleArray = <T,>(array: T[]): T[] => {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const handleSelectRoom = (room: Room) => {
    const targetCount = room.questionCount || 100;
    let selected: Question[] = [];

    if (room.uploadId) {
      const pdfPool = shuffleArray(allQuestions.filter((q) => q.upload_id === room.uploadId));
      selected = pdfPool.slice(0, Math.min(targetCount, pdfPool.length));
    } else if (room.id === 'room-full-mock' && !room.subjectFilter && !room.topicFilter) {
      const tamilPool = shuffleArray(allQuestions.filter((q) => q.subject === 'General Tamil'));
      const gsPool = shuffleArray(allQuestions.filter((q) => q.subject === 'General Studies'));
      const mathsPool = shuffleArray(
        allQuestions.filter((q) => q.subject === 'Aptitude & Mental Ability')
      );

      selected = shuffleArray([
        ...tamilPool.slice(0, 40),
        ...gsPool.slice(0, 40),
        ...mathsPool.slice(0, 20),
      ]);
    } else {
      let pool = allQuestions;

      if (room.subjectFilter) {
        pool = pool.filter((q) => q.subject.toLowerCase() === room.subjectFilter?.toLowerCase());
      }

      if (room.topicFilter) {
        if (room.topicFilter.includes('Unit 8') && room.topicFilter.includes('Unit 9')) {
          pool = pool.filter((q) => q.topic.includes('Unit 8') || q.topic.includes('Unit 9'));
        } else {
          pool = pool.filter((q) =>
            q.topic.toLowerCase().includes(room.topicFilter?.toLowerCase() || '')
          );
        }
      }

      if (pool.length === 0) {
        pool = allQuestions;
      }

      const shuffled = shuffleArray(pool);
      selected = shuffled.slice(0, Math.min(targetCount, shuffled.length));

      if (selected.length < targetCount) {
        const usedIds = new Set(selected.map((q) => q.id));
        const fallbackPool = shuffleArray(allQuestions.filter((q) => !usedIds.has(q.id)));
        selected = [...selected, ...fallbackPool.slice(0, targetCount - selected.length)];
      }
    }

    setActiveRoom({ ...room, questionCount: selected.length });
    setExamQuestions(selected);
    setCurrentTab('exam');
  };

  const handleStartRemedialTest = (topics: string[]) => {
    const targetCount = 100;
    const lowerTopics = topics.map((t) => t.toLowerCase());
    const matchingPool = shuffleArray(
      allQuestions.filter((q) =>
        lowerTopics.some(
          (lt) => q.topic.toLowerCase().includes(lt) || q.subject.toLowerCase().includes(lt)
        )
      )
    );

    const usedIds = new Set(matchingPool.map((q) => q.id));
    const remainingPool = shuffleArray(allQuestions.filter((q) => !usedIds.has(q.id)));
    const combined = [...matchingPool, ...remainingPool].slice(
      0,
      Math.min(targetCount, allQuestions.length)
    );

    const remedialRoom: Room = {
      id: `remedial_${Date.now()}`,
      title: 'Targeted Remedial Practice Quiz',
      title_tamil: 'பலவீனப் பகுதி சிறப்பு பயிற்சி தேர்வு',
      description: `கவனம் செலுத்த வேண்டிய தலைப்புகள்: ${topics.slice(0, 2).join(', ')} (${combined.length} வினாக்கள்)`,
      category: 'custom',
      durationMinutes: 90,
      questionCount: combined.length,
      icon: 'BrainCircuit',
      badge: 'Focus 100Q Quiz',
    };

    setActiveRoom(remedialRoom);
    setExamQuestions(combined);
    setCurrentTab('exam');
  };

  const handleFinishExam = async (attempt: ExamAttempt) => {
    const updatedHistory = [attempt, ...history];
    const newFocus = new Set(studyTargets.focusTopics);
    const newMastered = new Set(studyTargets.masteredTopics);

    attempt.topicBreakdown?.forEach((t) => {
      if (t.needsFocus || t.accuracy < 60) {
        newFocus.add(t.topic);
        newMastered.delete(t.topic);
      } else if (t.accuracy >= 80) {
        newMastered.add(t.topic);
        newFocus.delete(t.topic);
      }
    });

    const updatedTargets: StudyPlanTarget = {
      ...studyTargets,
      completedQuestionsToday: studyTargets.completedQuestionsToday + attempt.totalQuestions,
      completedTestsThisWeek: studyTargets.completedTestsThisWeek + 1,
      focusTopics: Array.from(newFocus),
      masteredTopics: Array.from(newMastered),
    };

    setHistory(updatedHistory);
    setStudyTargets(updatedTargets);
    setWeakTopics(computeWeakTopics(updatedHistory));
    setResultReturnTab('history');
    setCurrentResultAttempt(attempt);
    setCurrentTab('result');

    try {
      await userDataApi.saveAttempt(attempt, updatedTargets);
    } catch (e) {
      console.error('Failed to persist exam attempt to backend', e);
    }
  };

  const handleViewAttempt = (attempt: ExamAttempt) => {
    setResultReturnTab('history');
    setCurrentResultAttempt(attempt);
    setCurrentTab('result');
  };

  const handleInspectAdminAttempt = (attempt: AdminExamAttempt) => {
    setResultReturnTab('admin');
    setCurrentResultAttempt(attempt);
    setCurrentTab('result');
  };

  const handleRetakeRoom = () => {
    if (activeRoom) {
      handleSelectRoom({ ...activeRoom, questionCount: 100 });
    } else if (currentResultAttempt) {
      const room: Room = {
        id: currentResultAttempt.roomId,
        title: currentResultAttempt.roomTitle,
        title_tamil: currentResultAttempt.roomTitleTamil,
        description: 'Re-attempted 100-question test session',
        category: 'custom',
        durationMinutes: 90,
        questionCount: 100,
        icon: 'RotateCcw',
        badge: 'Retake',
      };
      handleSelectRoom(room);
    }
  };

  const handleClearHistory = async () => {
    setHistory([]);
    setWeakTopics([]);
    try {
      await userDataApi.clearAttempts();
    } catch (e) {
      console.error('Failed to clear history', e);
    }
  };

  const handleSaveCustomRoom = async (room: Room) => {
    const updated = [room, ...customRooms];
    setCustomRooms(updated);
    try {
      await userDataApi.saveCustomRooms(updated);
    } catch (e) {
      console.error('Failed to save custom room', e);
    }
  };

  const handleToggleStar = async (id: string) => {
    const updated = starredIds.includes(id)
      ? starredIds.filter((x) => x !== id)
      : [...starredIds, id];
    setStarredIds(updated);
    try {
      await userDataApi.saveStarred(updated);
    } catch (e) {
      console.error('Failed to save starred state', e);
    }
  };

  const handleUpdateTargets = async (targets: StudyPlanTarget) => {
    setStudyTargets(targets);
    try {
      await userDataApi.saveTargets(targets);
    } catch (e) {
      console.error('Failed to save targets', e);
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        <p className="text-sm font-semibold">Loading TNPSC Platform...</p>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      {currentTab !== 'exam' && (
        <Navbar
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          studyTargets={studyTargets}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {currentTab === 'dashboard' && (
          <DashboardPage
            studyTargets={studyTargets}
            history={history}
            onSelectRoom={handleSelectRoom}
            onNavigateTab={setCurrentTab}
            onViewAttempt={handleViewAttempt}
            oneLiners={allOneLiners}
            weakTopics={weakTopics}
            onStartRemedialTest={handleStartRemedialTest}
          />
        )}

        {currentTab === 'rooms' && (
          <RoomsPage
            onSelectRoom={handleSelectRoom}
            customRooms={customRooms}
            sharedRooms={sharedRooms}
            onSaveCustomRoom={handleSaveCustomRoom}
          />
        )}

        {currentTab === 'exam' && activeRoom && (
          <ExamEnginePage
            room={activeRoom}
            questions={examQuestions}
            onFinishExam={handleFinishExam}
            onExitExam={() => setCurrentTab('rooms')}
          />
        )}

        {currentTab === 'result' && currentResultAttempt && (
          <div className="space-y-4">
            {resultReturnTab === 'admin' && currentUser.role === 'admin' && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-900">
                  <ShieldCheck className="w-4 h-4 text-amber-700" />
                  <span>
                    Admin Inspection Mode: Viewing test sheet for{' '}
                    {currentResultAttempt.user?.fullName || 'Student'} (@
                    {currentResultAttempt.user?.username || 'user'})
                  </span>
                </div>
                <button
                  onClick={() => setCurrentTab('admin')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-900 text-white rounded-xl text-xs font-bold hover:bg-amber-800"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Admin Dashboard</span>
                </button>
              </div>
            )}

            <ExamResultPage
              attempt={currentResultAttempt}
              onRetakeRoom={handleRetakeRoom}
              onStartRemedialTest={handleStartRemedialTest}
              onNavigateTab={setCurrentTab}
            />
          </div>
        )}

        {currentTab === 'history' && (
          <ExamHistoryPage
            history={history}
            onViewAttempt={handleViewAttempt}
            onClearHistory={handleClearHistory}
            onRetakeAttempt={(att) => {
              const r: Room = {
                id: att.roomId,
                title: att.roomTitle,
                title_tamil: att.roomTitleTamil,
                description: 'Re-attempted 100-question test session',
                category: 'custom',
                durationMinutes: 90,
                questionCount: 100,
                icon: 'RotateCcw',
                badge: 'Retake',
              };
              handleSelectRoom(r);
            }}
          />
        )}

        {currentTab === 'studyplan' && (
          <StudyPlanPage
            studyTargets={studyTargets}
            onUpdateTargets={handleUpdateTargets}
            onStartRemedialTest={handleStartRemedialTest}
            onNavigateTab={setCurrentTab}
          />
        )}

        {currentTab === 'vault' && (
          <LearningVaultPage
            oneLiners={allOneLiners}
            starredIds={starredIds}
            onToggleStar={handleToggleStar}
            onStartCategoryTest={(subject) => {
              const matchingRoom = customRooms.find((r) => r.subjectFilter === subject) || {
                id: `quick_${Date.now()}`,
                title: `${subject} Practice Test`,
                title_tamil: `${subject} பயிற்சித் தேர்வு`,
                description: 'கற்றலுக்குப் பின் உடனே பயிற்சி செய்யும் 100 வினாக்கள் கொண்ட தேர்வு',
                category: 'custom',
                subjectFilter: subject,
                durationMinutes: 90,
                questionCount: 100,
                icon: 'Zap',
                badge: 'Post-Study 100Q',
              };
              handleSelectRoom({
                ...(matchingRoom as Room),
                questionCount: 100,
                durationMinutes: 90,
              });
            }}
          />
        )}

        {currentTab === 'admin' && currentUser.role === 'admin' && (
          <AdminDashboardPage
            currentUser={currentUser}
            onInspectAttempt={handleInspectAdminAttempt}
            onQuestionsUpdated={refreshExtraQuestions}
          />
        )}
      </main>
    </div>
  );
};

export default App;
