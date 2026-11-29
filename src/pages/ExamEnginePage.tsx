import React, { useState, useEffect } from 'react';
import { 
  Timer, 
  AlertCircle, 
  CheckCircle2, 
  XCircle, 
  Bookmark, 
  ArrowLeft, 
  ArrowRight, 
  Send, 
  Pause, 
  Play, 
  Lock, 
  BookOpenCheck, 
  Zap, 
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Layers
} from 'lucide-react';
import { Question, Room, ExamAttempt, TopicBreakdown } from '../types';

interface ExamEnginePageProps {
  room: Room;
  questions: Question[];
  onFinishExam: (attempt: ExamAttempt) => void;
  onExitExam: () => void;
}

const QUESTIONS_PER_PAGE = 10;

export const ExamEnginePage: React.FC<ExamEnginePageProps> = ({
  room,
  questions,
  onFinishExam,
  onExitExam,
}) => {
  const [currentPage, setCurrentPage] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<{ [qId: string]: number }>({});
  const [markedForReview, setMarkedForReview] = useState<Set<string>>(new Set());
  const [secondsRemaining, setSecondsRemaining] = useState<number>(room.durationMinutes * 60);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [showSubmitModal, setShowSubmitModal] = useState<boolean>(false);
  const [startTime] = useState<number>(Date.now());

  const totalPages = Math.ceil(questions.length / QUESTIONS_PER_PAGE);

  // Countdown timer effect
  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinalSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isPaused]);

  // Option selection with immediate evaluation and locking
  const handleSelectOption = (questionId: string, optionIndex: number) => {
    if (userAnswers[questionId] !== undefined) {
      // Locked: cannot change answer once chosen
      return;
    }

    setUserAnswers((prev) => ({
      ...prev,
      [questionId]: optionIndex,
    }));
  };

  const handleToggleMarkReview = (questionId: string) => {
    setMarkedForReview((prev) => {
      const copy = new Set(prev);
      if (copy.has(questionId)) {
        copy.delete(questionId);
      } else {
        copy.add(questionId);
      }
      return copy;
    });
  };

  // Pagination navigation with smooth scroll to top
  const goToNextPage = () => {
    if (currentPage < totalPages - 1) {
      setCurrentPage((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setShowSubmitModal(true);
    }
  };

  const goToPrevPage = () => {
    if (currentPage > 0) {
      setCurrentPage((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePaletteClick = (questionIndex: number) => {
    const targetPage = Math.floor(questionIndex / QUESTIONS_PER_PAGE);
    setCurrentPage(targetPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinalSubmit = () => {
    const timeSpent = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    let correctCount = 0;
    let incorrectCount = 0;
    let skippedCount = 0;

    const topicStats: { [key: string]: { topicTamil: string; subject: string; total: number; correct: number } } = {};

    questions.forEach((q) => {
      if (!topicStats[q.topic]) {
        topicStats[q.topic] = {
          topicTamil: q.topic_tamil || q.topic,
          subject: q.subject,
          total: 0,
          correct: 0,
        };
      }
      topicStats[q.topic].total += 1;

      const chosen = userAnswers[q.id];
      if (chosen === undefined) {
        skippedCount++;
      } else if (chosen === q.answer_index) {
        correctCount++;
        topicStats[q.topic].correct += 1;
      } else {
        incorrectCount++;
      }
    });

    const topicBreakdown: TopicBreakdown[] = Object.entries(topicStats).map(([topic, stat]) => {
      const acc = Math.round((stat.correct / stat.total) * 100);
      return {
        topic,
        topicTamil: stat.topicTamil,
        subject: stat.subject,
        total: stat.total,
        correct: stat.correct,
        accuracy: acc,
        needsFocus: acc < 60,
      };
    });

    const accuracy = questions.length > 0 
      ? Math.round((correctCount / questions.length) * 100) 
      : 0;

    const attempt: ExamAttempt = {
      id: `attempt_${Date.now()}`,
      roomId: room.id,
      roomTitle: room.title,
      roomTitleTamil: room.title_tamil,
      date: new Date().toISOString(),
      totalQuestions: questions.length,
      score: correctCount,
      correctCount,
      incorrectCount,
      skippedCount,
      accuracy,
      timeSpentSeconds: timeSpent,
      userAnswers,
      questions,
      topicBreakdown,
    };

    onFinishExam(attempt);
  };

  // Format time
  const mins = Math.floor(secondsRemaining / 60);
  const secs = secondsRemaining % 60;
  const timeFormatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  const isTimeCritical = secondsRemaining <= 300; // < 5 mins

  // Real-time score counters for immediate feedback
  let liveCorrect = 0;
  let liveWrong = 0;
  questions.forEach((q) => {
    const chosen = userAnswers[q.id];
    if (chosen !== undefined) {
      if (chosen === q.answer_index) liveCorrect++;
      else liveWrong++;
    }
  });

  const answeredCount = Object.keys(userAnswers).length;
  const markedCount = markedForReview.size;
  const unvisitedCount = questions.length - answeredCount;

  // Questions for the current 10-question page
  const pageStartIndex = currentPage * QUESTIONS_PER_PAGE;
  const pageQuestions = questions.slice(pageStartIndex, pageStartIndex + QUESTIONS_PER_PAGE);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans -m-4 sm:-m-6 lg:-m-8">
      {/* Exam Header */}
      <header className="sticky top-0 z-30 bg-slate-900 text-white border-b border-slate-800 shadow-md px-2.5 sm:px-6 py-2.5 sm:py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          {/* Left: Exit & Title */}
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <button
              onClick={onExitExam}
              className="p-1 sm:px-2.5 sm:py-1 text-slate-400 hover:text-white flex items-center gap-1 font-semibold rounded-lg hover:bg-slate-800 transition-colors shrink-0"
              title="வெளியேறு (Exit)"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline text-xs">வெளியேறு (Exit)</span>
            </button>
            <div className="h-4 w-px bg-slate-700 hidden sm:block shrink-0" />
            <div className="min-w-0">
              <h1 className="font-extrabold text-xs sm:text-base tamil-font text-white leading-tight truncate max-w-[120px] xs:max-w-[160px] sm:max-w-xs md:max-w-md">
                {room.title_tamil}
              </h1>
              <div className="hidden sm:flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-bold truncate">
                  <Zap className="w-3 h-3 shrink-0" />
                  பக்கத்திற்கு 10 வினாக்கள் & உடனடி பூட்டு முறை (10 Questions/Page)
                </span>
              </div>
            </div>
          </div>

          {/* Right: Live Score & Timer & Submit */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Live accuracy pills */}
            <div className="hidden lg:flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700">
              <span className="flex items-center gap-1 text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" /> {liveCorrect} சரி
              </span>
              <span className="text-slate-600">|</span>
              <span className="flex items-center gap-1 text-rose-400">
                <XCircle className="w-3.5 h-3.5" /> {liveWrong} தவறு
              </span>
            </div>

            <button
              onClick={() => setIsPaused(!isPaused)}
              className="hidden md:flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg bg-slate-800 text-slate-300 hover:text-white transition-colors"
            >
              {isPaused ? <Play className="w-3.5 h-3.5 text-emerald-400" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{isPaused ? 'தொடர்' : 'இடைநிறுத்து'}</span>
            </button>

            <div className={`flex items-center gap-1 sm:gap-1.5 px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl font-mono text-xs sm:text-base font-extrabold shadow-inner shrink-0 ${
              isTimeCritical 
                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40 animate-pulse' 
                : 'bg-slate-800 text-emerald-400 border border-slate-700'
            }`}>
              <Timer className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>{timeFormatted}</span>
            </div>

            <button
              onClick={() => setShowSubmitModal(true)}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl shadow-md active:scale-95 transition-all flex items-center gap-1 shrink-0"
            >
              <Send className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="hidden xs:inline">சமர்ப்பி (Submit)</span>
              <span className="xs:hidden">சமர்ப்பி</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main CBT Split View */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6 grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Left: 10 Questions on this page (3 cols on lg) */}
        <div className="lg:col-span-3 space-y-4 sm:space-y-6">
          {/* Page Top Banner */}
          <div className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-slate-200 shadow-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-lg sm:rounded-xl bg-emerald-100 text-emerald-800 font-extrabold text-[11px] sm:text-xs shrink-0">
                பக்கம் {currentPage + 1} / {totalPages}
              </span>
              <span className="text-[11px] sm:text-xs text-slate-500 font-semibold">
                (வினாக்கள் {pageStartIndex + 1} - {Math.min(pageStartIndex + QUESTIONS_PER_PAGE, questions.length)})
              </span>
            </div>

            <div className="text-[11px] sm:text-xs text-slate-500 shrink-0">
              மொத்தம்: <b className="text-slate-900">{questions.length}</b>
            </div>
          </div>

          {/* List of 10 Question Cards */}
          {pageQuestions.map((q, qLocalIdx) => {
            const globalIdx = pageStartIndex + qLocalIdx;
            const hasAnswered = userAnswers[q.id] !== undefined;
            const chosenOption = userAnswers[q.id];
            const isMarked = markedForReview.has(q.id);

            return (
              <div 
                key={q.id}
                id={`q-card-${globalIdx}`}
                className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-7 border border-slate-200 shadow-xs sm:shadow-sm transition-all space-y-4 sm:space-y-5"
              >
                {/* Question Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-wrap">
                    <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-slate-900 text-white font-extrabold text-xs flex items-center justify-center shadow-xs shrink-0">
                      {globalIdx + 1}
                    </span>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 shrink-0">
                      {q.subject_tamil || q.subject}
                    </span>
                    <span className="text-xs text-slate-400 font-medium hidden sm:inline truncate">
                      • {q.topic_tamil || q.topic}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    {hasAnswered && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        <Lock className="w-3 h-3 text-slate-500" />
                        <span className="hidden xs:inline">பூட்டப்பட்டது</span>
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => handleToggleMarkReview(q.id)}
                      className={`flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-xl border transition-all ${
                        isMarked
                          ? 'bg-purple-100 text-purple-800 border-purple-300'
                          : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border-slate-200'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isMarked ? 'fill-purple-600 text-purple-600' : ''}`} />
                      <span className="hidden sm:inline tamil-font">
                        {isMarked ? 'குறிக்கப்பட்டது' : 'மறுபார்வை'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Question Text in Pure Tamil & English */}
                <div className="space-y-2">
                  <h3 className="text-sm sm:text-lg font-bold text-slate-900 leading-relaxed tamil-font">
                    {q.question_tamil || q.question}
                  </h3>
                  {q.question_english && q.question_tamil && q.question_english !== q.question_tamil && (
                    <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed font-sans border-l-2 border-emerald-500/60 pl-2.5 py-0.5 bg-slate-50/70 rounded-r-lg">
                      {q.question_english}
                    </p>
                  )}
                </div>

                {/* 4 Options Cards */}
                <div className="space-y-2 sm:space-y-2.5">
                  {q.options.map((opt, oIdx) => {
                    const isSelected = chosenOption === oIdx;
                    const isCorrectOption = q.answer_index === oIdx;
                    const optLabels = ['A', 'B', 'C', 'D', 'E'];

                    let cardStyle = 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800';
                    let badgeStyle = 'bg-slate-100 text-slate-600';
                    let statusBadge = null;

                    if (hasAnswered) {
                      if (isCorrectOption) {
                        // Correct option is ALWAYS Solid GREEN
                        cardStyle = 'border-emerald-600 bg-emerald-50 text-emerald-950 font-bold shadow-xs';
                        badgeStyle = 'bg-emerald-600 text-white shadow-sm';
                        statusBadge = (
                          <span className="flex items-center gap-1 text-emerald-700 text-xs font-extrabold shrink-0">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span className="hidden xs:inline">சரியான விடை</span>
                          </span>
                        );
                      } else if (isSelected && !isCorrectOption) {
                        // Selected wrong option is Solid RED
                        cardStyle = 'border-rose-600 bg-rose-50 text-rose-950 font-bold shadow-xs';
                        badgeStyle = 'bg-rose-600 text-white shadow-sm';
                        statusBadge = (
                          <span className="flex items-center gap-1 text-rose-600 text-xs font-extrabold shrink-0">
                            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                            <span className="hidden xs:inline">தவறான விடை</span>
                          </span>
                        );
                      } else {
                        cardStyle = 'border-slate-200 bg-slate-50/40 text-slate-400 opacity-60';
                      }
                    }

                    return (
                      <div
                        key={oIdx}
                        onClick={() => handleSelectOption(q.id, oIdx)}
                        className={`p-3 sm:p-3.5 rounded-xl sm:rounded-2xl border-2 transition-all flex items-center justify-between gap-2.5 sm:gap-3.5 ${cardStyle} ${
                          hasAnswered ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
                          <div className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 transition-all ${badgeStyle}`}>
                            {optLabels[oIdx]}
                          </div>
                          <span className="text-xs sm:text-base tamil-font leading-snug break-words">
                            {opt}
                          </span>
                        </div>
                        {statusBadge}
                      </div>
                    );
                  })}
                </div>

                {/* Instant Explanation Card */}
                {hasAnswered && (
                  <div className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all ${
                    chosenOption === q.answer_index
                      ? 'bg-emerald-50/80 border-emerald-300'
                      : 'bg-rose-50/80 border-rose-300'
                  }`}>
                    <div className="flex items-center gap-2 mb-1.5 font-bold text-xs sm:text-sm">
                      {chosenOption === q.answer_index ? (
                        <span className="flex items-center gap-1.5 text-emerald-800">
                          <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>🎉 அருமை! சரியான விடை (Correct Answer)</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-rose-800 flex-wrap">
                          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                          <span>தவறான விடை. சரியான விடை: <b className="text-emerald-700 underline">{q.options[q.answer_index]}</b></span>
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-800 pt-2 border-t border-slate-200/60">
                      <p className="font-bold text-slate-900 mb-1 flex items-center gap-1">
                        <BookOpenCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>விளக்கம் (Explanation & Reference):</span>
                      </p>
                      <p className="leading-relaxed tamil-font">
                        {q.explanation || q.explanation_tamil}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Bottom Pagination Bar: Next Page scrolls to top! */}
          <div className="bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-slate-200 shadow-xs sm:shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              onClick={goToPrevPage}
              disabled={currentPage === 0}
              className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>முந்தைய 10 (Prev)</span>
            </button>

            <div className="flex items-center gap-2 text-xs font-bold text-slate-600 order-first sm:order-none">
              <span>பக்கம் {currentPage + 1} / {totalPages}</span>
            </div>

            {currentPage < totalPages - 1 ? (
              <button
                onClick={goToNextPage}
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md active:scale-95 transition-all"
              >
                <span>அடுத்த 10 (Next)</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => setShowSubmitModal(true)}
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-md active:scale-95 transition-all"
              >
                <Send className="w-4 h-4 text-emerald-400" />
                <span>தேர்வை சமர்ப்பி (Submit)</span>
              </button>
            )}
          </div>
        </div>

        {/* Right: Question Palette & Overview (1 col on lg) */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-6 lg:sticky lg:top-20 h-fit">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 tamil-font mb-4 flex items-center justify-between">
              <span>வினா பலகை (Palette)</span>
              <span className="text-xs text-slate-400 font-normal">10 வினாக்கள் / பக்கம்</span>
            </h3>

            {/* Status Counter with Live Green/Red */}
            <div className="grid grid-cols-2 gap-2 text-[11px] mb-5">
              <div className="flex items-center gap-2 p-2 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-100">
                <span className="w-3 h-3 rounded-full bg-emerald-600" />
                <span>சரியானவை: <b>{liveCorrect}</b></span>
              </div>
              <div className="flex items-center gap-2 p-2 rounded-xl bg-rose-50 text-rose-900 border border-rose-100">
                <span className="w-3 h-3 rounded-full bg-rose-600" />
                <span>தவறானவை: <b>{liveWrong}</b></span>
              </div>
              <div className="flex items-center gap-2 p-2 rounded-xl bg-purple-50 text-purple-900 border border-purple-100">
                <span className="w-3 h-3 rounded-full bg-purple-600" />
                <span>மறுபார்வை: <b>{markedCount}</b></span>
              </div>
              <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-100 text-slate-700 border border-slate-200">
                <span className="w-3 h-3 rounded-full bg-slate-400" />
                <span>மீதமுள்ளவை: <b>{unvisitedCount}</b></span>
              </div>
            </div>

            {/* Palette Buttons Grid */}
            <div className="grid grid-cols-5 gap-2 max-h-[360px] overflow-y-auto pr-1">
              {questions.map((q, idx) => {
                const chosen = userAnswers[q.id];
                const isAnswered = chosen !== undefined;
                const isCorrect = isAnswered && chosen === q.answer_index;
                const isMarked = markedForReview.has(q.id);
                const isCurrentPage = Math.floor(idx / QUESTIONS_PER_PAGE) === currentPage;

                let btnClass = 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200';
                if (isAnswered) {
                  if (isCorrect) {
                    btnClass = 'bg-emerald-600 text-white border-emerald-600 shadow-xs';
                  } else {
                    btnClass = 'bg-rose-600 text-white border-rose-600 shadow-xs';
                  }
                } else if (isMarked) {
                  btnClass = 'bg-purple-600 text-white border-purple-600 shadow-xs';
                }

                if (isCurrentPage) {
                  btnClass += ' ring-2 ring-slate-900 ring-offset-1 font-black';
                }

                return (
                  <button
                    key={q.id}
                    onClick={() => handlePaletteClick(idx)}
                    className={`h-9 rounded-xl text-xs font-bold border transition-all flex items-center justify-center ${btnClass}`}
                    title={`வினா ${idx + 1}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Submit Block */}
          <div className="pt-4 border-t border-slate-100">
            <button
              onClick={() => setShowSubmitModal(true)}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-3 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 active:scale-98"
            >
              <Send className="w-3.5 h-3.5 text-emerald-400" />
              <span>தேர்வை முடி (Submit Exam)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>

            <h3 className="text-xl font-extrabold text-slate-900 tamil-font">
              தேர்வை சமர்ப்பிக்க விரும்புகிறீர்களா?
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              உங்கள் தேர்வு முடிவுகள் மற்றும் பலவீனப் பகுதிகள் பகுப்பாய்வு அறிக்கை கணக்கிடப்படும்.
            </p>

            {/* Summary Box */}
            <div className="my-5 p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between text-slate-700">
                <span>மொத்த வினாக்கள்:</span>
                <span className="font-bold">{questions.length}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>சரியான விடைகள்:</span>
                <span className="font-bold">{liveCorrect}</span>
              </div>
              <div className="flex justify-between text-rose-600 font-semibold">
                <span>தவறான விடைகள்:</span>
                <span className="font-bold">{liveWrong}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>விடையளிக்காதவை:</span>
                <span className="font-bold">{unvisitedCount}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowSubmitModal(false)}
                className="flex-1 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                தொடர்ந்து எழுது (Continue)
              </button>
              <button
                onClick={handleFinalSubmit}
                className="flex-1 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md shadow-emerald-600/20 active:scale-95 transition-all"
              >
                சமர்ப்பி (Submit Now)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
