import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { DashboardPage } from './pages/DashboardPage';
import { RoomsPage } from './pages/RoomsPage';
import { ExamEnginePage } from './pages/ExamEnginePage';
import { ExamResultPage } from './pages/ExamResultPage';
import { ExamHistoryPage } from './pages/ExamHistoryPage';
import { StudyPlanPage } from './pages/StudyPlanPage';
import { LearningVaultPage } from './pages/LearningVaultPage';

import questionsRaw from './data/questions.json';
import oneLinersRaw from './data/one_liners.json';
import { Question, OneLiner, Room, ExamAttempt, StudyPlanTarget } from './types';
import { 
  getExamHistory, 
  saveExamAttempt, 
  clearExamHistory, 
  getStudyTargets, 
  saveStudyTargets, 
  getStarredOneLiners, 
  toggleStarOneLiner, 
  getCustomRooms, 
  saveCustomRoom,
  getWeakTopicsFromHistory
} from './utils/storage';

const allQuestions: Question[] = questionsRaw as Question[];
const allOneLiners: OneLiner[] = oneLinersRaw as OneLiner[];

export const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [currentResultAttempt, setCurrentResultAttempt] = useState<ExamAttempt | null>(null);

  // Storage state
  const [history, setHistory] = useState<ExamAttempt[]>([]);
  const [studyTargets, setStudyTargets] = useState<StudyPlanTarget>(getStudyTargets());
  const [starredIds, setStarredIds] = useState<string[]>([]);
  const [customRooms, setCustomRooms] = useState<Room[]>([]);
  const [weakTopics, setWeakTopics] = useState<{ topic: string; total: number; correct: number; accuracy: number }[]>([]);

  useEffect(() => {
    setHistory(getExamHistory());
    setStudyTargets(getStudyTargets());
    setStarredIds(getStarredOneLiners());
    setCustomRooms(getCustomRooms());
    setWeakTopics(getWeakTopicsFromHistory());
  }, []);

  // Helper to shuffle questions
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

    if (room.id === 'room-full-mock' && !room.subjectFilter && !room.topicFilter) {
      // Balanced 100-question mock: 40 General Tamil + 40 General Studies + 20 Aptitude
      const tamilPool = shuffleArray(allQuestions.filter(q => q.subject === 'General Tamil'));
      const gsPool = shuffleArray(allQuestions.filter(q => q.subject === 'General Studies'));
      const mathsPool = shuffleArray(allQuestions.filter(q => q.subject === 'Aptitude & Mental Ability'));

      selected = [
        ...tamilPool.slice(0, 40),
        ...gsPool.slice(0, 40),
        ...mathsPool.slice(0, 20),
      ];
      selected = shuffleArray(selected);
    } else {
      let pool = allQuestions;

      if (room.subjectFilter) {
        pool = pool.filter(q => q.subject.toLowerCase() === room.subjectFilter?.toLowerCase());
      }

      if (room.topicFilter) {
        if (room.topicFilter.includes('Unit 8') && room.topicFilter.includes('Unit 9')) {
          pool = pool.filter(q => q.topic.includes('Unit 8') || q.topic.includes('Unit 9'));
        } else {
          pool = pool.filter(q => q.topic.toLowerCase().includes(room.topicFilter?.toLowerCase() || ''));
        }
      }

      if (pool.length === 0) {
        pool = allQuestions;
      }

      const shuffled = shuffleArray(pool);
      selected = shuffled.slice(0, Math.min(targetCount, shuffled.length));

      // Top up without duplicates if a narrow topic pool has fewer than targetCount questions
      if (selected.length < targetCount) {
        const usedIds = new Set(selected.map(q => q.id));
        const fallbackPool = shuffleArray(allQuestions.filter(q => !usedIds.has(q.id)));
        selected = [...selected, ...fallbackPool.slice(0, targetCount - selected.length)];
      }
    }

    setActiveRoom({ ...room, questionCount: selected.length });
    setExamQuestions(selected);
    setCurrentTab('exam');
  };

  const handleStartRemedialTest = (topics: string[]) => {
    const targetCount = 100;
    const lowerTopics = topics.map(t => t.toLowerCase());
    const matchingPool = shuffleArray(
      allQuestions.filter(q =>
        lowerTopics.some(lt => q.topic.toLowerCase().includes(lt) || q.subject.toLowerCase().includes(lt))
      )
    );

    const usedIds = new Set(matchingPool.map(q => q.id));
    const remainingPool = shuffleArray(allQuestions.filter(q => !usedIds.has(q.id)));
    const combined = [...matchingPool, ...remainingPool].slice(0, Math.min(targetCount, allQuestions.length));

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

  const handleFinishExam = (attempt: ExamAttempt) => {
    saveExamAttempt(attempt);
    setHistory(getExamHistory());
    setStudyTargets(getStudyTargets());
    setWeakTopics(getWeakTopicsFromHistory());
    setCurrentResultAttempt(attempt);
    setCurrentTab('result');
  };

  const handleViewAttempt = (attempt: ExamAttempt) => {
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

  const handleClearHistory = () => {
    clearExamHistory();
    setHistory([]);
    setWeakTopics([]);
  };

  const handleSaveCustomRoom = (room: Room) => {
    saveCustomRoom(room);
    setCustomRooms(getCustomRooms());
  };

  const handleToggleStar = (id: string) => {
    const updated = toggleStarOneLiner(id);
    setStarredIds(updated);
  };

  const handleUpdateTargets = (targets: StudyPlanTarget) => {
    saveStudyTargets(targets);
    setStudyTargets(targets);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      {/* Hide Navbar during active Exam Engine for full distraction-free focus */}
      {currentTab !== 'exam' && (
        <Navbar 
          currentTab={currentTab} 
          setCurrentTab={setCurrentTab} 
          studyTargets={studyTargets} 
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
          <ExamResultPage
            attempt={currentResultAttempt}
            onRetakeRoom={handleRetakeRoom}
            onStartRemedialTest={handleStartRemedialTest}
            onNavigateTab={setCurrentTab}
          />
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
              const matchingRoom = customRooms.find(r => r.subjectFilter === subject) || {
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
              handleSelectRoom({ ...(matchingRoom as Room), questionCount: 100, durationMinutes: 90 });
            }}
          />
        )}
      </main>
    </div>
  );
};

export default App;
