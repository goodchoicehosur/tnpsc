import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { 
  Award, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  ArrowRight, 
  RotateCcw, 
  BookOpenCheck, 
  Timer, 
  BarChart2, 
  Target, 
  Sparkles,
  HelpCircle,
  BrainCircuit,
  Filter,
  Flame
} from 'lucide-react';
import { ExamAttempt, TopicBreakdown } from '../types';

interface ExamResultPageProps {
  attempt: ExamAttempt;
  onRetakeRoom: () => void;
  onStartRemedialTest: (topics: string[]) => void;
  onNavigateTab: (tab: string) => void;
}

export const ExamResultPage: React.FC<ExamResultPageProps> = ({
  attempt,
  onRetakeRoom,
  onStartRemedialTest,
  onNavigateTab,
}) => {
  const [filterType, setFilterType] = useState<'all' | 'incorrect' | 'correct' | 'skipped'>('all');

  useEffect(() => {
    if (attempt.accuracy >= 65) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    }
  }, [attempt.accuracy]);

  const weakTopics = attempt.topicBreakdown.filter(t => t.needsFocus || t.accuracy < 60);
  const averageTimePerQ = Math.round(attempt.timeSpentSeconds / (attempt.totalQuestions || 1));

  // Filtered review questions
  const filteredQuestions = attempt.questions.filter((q) => {
    const chosen = attempt.userAnswers[q.id];
    if (filterType === 'all') return true;
    if (filterType === 'skipped') return chosen === undefined;
    if (filterType === 'correct') return chosen === q.answer_index;
    if (filterType === 'incorrect') return chosen !== undefined && chosen !== q.answer_index;
    return true;
  });

  return (
    <div className="space-y-8 pb-16 max-w-5xl mx-auto">
      {/* Top Banner / Scorecard */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 text-white p-6 sm:p-8 shadow-xl border border-emerald-900/50">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 relative z-10">
          <div className="text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>தேர்வு முடிவு அறிக்கை (Exam Performance Analysis)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tamil-font">
              {attempt.roomTitleTamil}
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              {new Date(attempt.date).toLocaleString('ta-IN', { dateStyle: 'long', timeStyle: 'short' })}
            </p>
          </div>

          {/* Big Score Dial */}
          <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15">
            <div className="text-center px-2">
              <span className="block text-3xl sm:text-4xl font-black text-white">
                {attempt.score} <span className="text-base text-emerald-300 font-normal">/ {attempt.totalQuestions}</span>
              </span>
              <span className="text-[11px] text-emerald-200 uppercase tracking-wider font-bold">மதிப்பெண் (Score)</span>
            </div>
            <div className="h-10 w-px bg-white/20" />
            <div className="text-center px-2">
              <span className={`block text-3xl sm:text-4xl font-black ${
                attempt.accuracy >= 75 ? 'text-emerald-400' : attempt.accuracy >= 50 ? 'text-amber-400' : 'text-rose-400'
              }`}>
                {attempt.accuracy}%
              </span>
              <span className="text-[11px] text-slate-300 uppercase tracking-wider font-bold">துல்லியம் (Accuracy)</span>
            </div>
          </div>
        </div>

        {/* 4 Stat Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-white/10 relative z-10 text-center sm:text-left">
          <div className="bg-white/5 rounded-xl p-3 border border-white/10">
            <p className="text-xs text-emerald-300 font-semibold flex items-center justify-center sm:justify-start gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> சரியானவை (Correct)
            </p>
            <p className="text-xl font-black mt-1">{attempt.correctCount}</p>
          </div>
          <div className="bg-white/5 rounded-xl p-3 border border-white/10">
            <p className="text-xs text-rose-300 font-semibold flex items-center justify-center sm:justify-start gap-1">
              <XCircle className="w-3.5 h-3.5" /> தவறானவை (Incorrect)
            </p>
            <p className="text-xl font-black mt-1">{attempt.incorrectCount}</p>
          </div>
          <div className="bg-white/5 rounded-xl p-3 border border-white/10">
            <p className="text-xs text-amber-300 font-semibold flex items-center justify-center sm:justify-start gap-1">
              <HelpCircle className="w-3.5 h-3.5" /> விடுபட்டவை (Skipped)
            </p>
            <p className="text-xl font-black mt-1">{attempt.skippedCount}</p>
          </div>
          <div className="bg-white/5 rounded-xl p-3 border border-white/10">
            <p className="text-xs text-teal-300 font-semibold flex items-center justify-center sm:justify-start gap-1">
              <Timer className="w-3.5 h-3.5" /> வேகம் (Avg Speed)
            </p>
            <p className="text-xl font-black mt-1">{averageTimePerQ} வினாடி / கேள்வி</p>
          </div>
        </div>
      </div>

      {/* 🚨 CORE SECTION: "WHERE TO FOCUS NEXT" (கவனம் செலுத்த வேண்டிய பகுதிகள்) */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shadow-xs">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tamil-font">
                அடுத்ததாக நீங்கள் கவனம் செலுத்த வேண்டிய பகுதிகள் (Focus Areas Diagnostics)
              </h2>
              <p className="text-xs text-slate-500">
                இந்த தேர்வில் குறைந்த மதிப்பெண் பெற்ற தலைப்புகளின் விரிவான ஆய்வு & இலக்கு பரிந்துரை.
              </p>
            </div>
          </div>

          {weakTopics.length > 0 && (
            <button
              onClick={() => onStartRemedialTest(weakTopics.map(w => w.topic))}
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-md shadow-rose-600/20 flex items-center gap-2 active:scale-95 transition-all self-start sm:self-auto"
            >
              <BrainCircuit className="w-4 h-4" />
              <span>பலவீனப் பகுதிகளில் மறுபயிற்சி தேர்வு எடு</span>
            </button>
          )}
        </div>

        {/* Topic Breakdown Progress Cards */}
        <div className="space-y-4">
          {attempt.topicBreakdown.map((t, idx) => {
            const isWeak = t.accuracy < 60;
            const isGood = t.accuracy >= 75;

            return (
              <div 
                key={idx}
                className={`p-4 rounded-2xl border transition-all ${
                  isWeak 
                    ? 'bg-rose-50/60 border-rose-200' 
                    : isGood 
                    ? 'bg-emerald-50/50 border-emerald-200' 
                    : 'bg-amber-50/40 border-amber-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                        isWeak ? 'bg-rose-200 text-rose-900' : isGood ? 'bg-emerald-200 text-emerald-900' : 'bg-amber-200 text-amber-900'
                      }`}>
                        {isWeak ? '🚨 தீவிர கவனம் தேவை' : isGood ? '✅ ஆளுமை பெற்றது' : '⚠️ திருப்புதல் தேவை'}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">{t.subject}</span>
                    </div>
                    <h3 className="font-bold text-sm sm:text-base text-slate-900 mt-1 tamil-font">
                      {t.topicTamil} <span className="text-xs text-slate-500 font-normal">({t.topic})</span>
                    </h3>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-slate-600">
                      {t.correct} / {t.total} சரி
                    </span>
                    <span className={`text-base font-black ${
                      isWeak ? 'text-rose-600' : isGood ? 'text-emerald-700' : 'text-amber-700'
                    }`}>
                      {t.accuracy}%
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${
                      isWeak ? 'bg-rose-500' : isGood ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                    style={{ width: `${t.accuracy}%` }}
                  />
                </div>

                {/* Specific Advice for this topic */}
                <div className="mt-3 flex items-center justify-between text-xs">
                  <p className="text-slate-600">
                    💡 <b>வழிகாட்டுதல்: </b>
                    {isWeak 
                      ? 'இத்தலைப்பில் உள்ள ஒருவரி வினாக்களை "கற்றல் அரங்கத்தில்" மறுபடியும் படித்து குறிப்பெடுக்கவும்.' 
                      : isGood 
                      ? 'சிறப்பான தயாரிப்பு! அடுத்தடுத்த முழு மாதிரித் தேர்வுகளில் இந்த துல்லியத்தைத் தக்கவையுங்கள்.' 
                      : 'பயிற்சி வினாக்களை மீண்டும் எடுத்து 80% மேல் உயர்த்த திட்டமிடுங்கள்.'}
                  </p>
                  
                  {isWeak && (
                    <button
                      onClick={() => onStartRemedialTest([t.topic])}
                      className="text-xs font-bold text-rose-700 hover:text-rose-800 underline whitespace-nowrap ml-2"
                    >
                      பயிற்சி செய்க
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <button
              onClick={onRetakeRoom}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-4 py-2.5 rounded-xl text-xs sm:text-sm flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>இத்தேர்வை மீண்டும் எழுது (Retake Exam)</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigateTab('vault')}
              className="bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold px-4 py-2.5 rounded-xl text-xs sm:text-sm flex items-center gap-1.5 transition-colors"
            >
              <BookOpenCheck className="w-4 h-4" />
              <span>கற்றல் அரங்கிற்குச் செல் (One-Liners Vault)</span>
            </button>

            <button
              onClick={() => onNavigateTab('studyplan')}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs sm:text-sm flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
            >
              <Target className="w-4 h-4" />
              <span>படிப்புத் திட்டம் & இலக்குகள் அமை</span>
            </button>
          </div>
        </div>
      </div>

      {/* Comprehensive Question Review */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tamil-font">
              விரிவான வினா-விடை திருத்தம் (Question by Question Review)
            </h2>
            <p className="text-xs text-slate-500">
              உங்கள் பதில்கள், சரியான விடைகள் மற்றும் விரிவான விளக்கங்கள்
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold overflow-x-auto scrollbar-none">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-lg transition-all ${filterType === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
            >
              அனைத்தும் ({attempt.totalQuestions})
            </button>
            <button
              onClick={() => setFilterType('incorrect')}
              className={`px-3 py-1.5 rounded-lg transition-all ${filterType === 'incorrect' ? 'bg-rose-600 text-white shadow-xs' : 'text-rose-700'}`}
            >
              தவறானவை ({attempt.incorrectCount})
            </button>
            <button
              onClick={() => setFilterType('correct')}
              className={`px-3 py-1.5 rounded-lg transition-all ${filterType === 'correct' ? 'bg-emerald-600 text-white shadow-xs' : 'text-emerald-700'}`}
            >
              சரியானவை ({attempt.correctCount})
            </button>
            <button
              onClick={() => setFilterType('skipped')}
              className={`px-3 py-1.5 rounded-lg transition-all ${filterType === 'skipped' ? 'bg-slate-700 text-white shadow-xs' : 'text-slate-600'}`}
            >
              விடுபட்டவை ({attempt.skippedCount})
            </button>
          </div>
        </div>

        {/* Question Cards */}
        <div className="space-y-4">
          {filteredQuestions.map((q, idx) => {
            const chosen = attempt.userAnswers[q.id];
            const isCorrect = chosen === q.answer_index;
            const isSkipped = chosen === undefined;

            return (
              <div 
                key={q.id}
                className={`p-5 rounded-2xl border transition-all ${
                  isSkipped 
                    ? 'border-slate-200 bg-slate-50/50' 
                    : isCorrect 
                    ? 'border-emerald-200 bg-emerald-50/30' 
                    : 'border-rose-200 bg-rose-50/30'
                }`}
              >
                {/* Meta */}
                <div className="flex items-center justify-between mb-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-slate-700">Q{attempt.questions.findIndex(x => x.id === q.id) + 1}</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-semibold">{q.subject_tamil || q.subject}</span>
                    <span className="text-slate-400 hidden sm:inline">• {q.topic_tamil || q.topic}</span>
                  </div>

                  <div>
                    {isSkipped ? (
                      <span className="text-xs font-bold text-slate-500 bg-slate-200 px-2 py-0.5 rounded-full">விடையளிக்கவில்லை</span>
                    ) : isCorrect ? (
                      <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> சரி (+1)
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-rose-800 bg-rose-100 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> தவறு
                      </span>
                    )}
                  </div>
                </div>

                {/* Question */}
                <div className="space-y-1.5 mb-4">
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 tamil-font leading-relaxed">
                    {q.question_tamil || q.question}
                  </h4>
                  {q.question_english && q.question_tamil && q.question_english !== q.question_tamil && (
                    <p className="text-xs text-slate-600 font-medium leading-relaxed font-sans border-l-2 border-emerald-500/60 pl-2 py-0.5 bg-slate-50 rounded-r">
                      {q.question_english}
                    </p>
                  )}
                </div>

                {/* Options display */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
                  {q.options.map((opt, oIdx) => {
                    const isStudentChoice = chosen === oIdx;
                    const isRightAnswer = q.answer_index === oIdx;

                    let optStyle = 'border-slate-200 bg-white text-slate-700';
                    if (isRightAnswer) {
                      optStyle = 'border-emerald-500 bg-emerald-100 text-emerald-950 font-bold';
                    } else if (isStudentChoice && !isRightAnswer) {
                      optStyle = 'border-rose-500 bg-rose-100 text-rose-950 line-through';
                    }

                    return (
                      <div 
                        key={oIdx} 
                        className={`p-3 rounded-xl border text-xs sm:text-sm flex items-center justify-between ${optStyle}`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-md bg-slate-200/60 font-bold flex items-center justify-center text-[10px]">
                            {['A', 'B', 'C', 'D', 'E'][oIdx]}
                          </span>
                          <span className="tamil-font">{opt}</span>
                        </div>
                        {isRightAnswer && <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />}
                        {isStudentChoice && !isRightAnswer && <XCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                      </div>
                    );
                  })}
                </div>

                {/* Explanation Box */}
                <div className="p-3.5 rounded-xl bg-slate-100 text-slate-800 text-xs border border-slate-200">
                  <p className="font-bold text-slate-900 mb-1 flex items-center gap-1">
                    <BookOpenCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>விளக்கம் (Explanation & Reference):</span>
                  </p>
                  <p className="leading-relaxed tamil-font">{q.explanation || q.explanation_tamil}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
