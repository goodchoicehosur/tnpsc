import React, { useState } from 'react';
import { 
  Flame, 
  Target, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight, 
  BookOpen, 
  Landmark, 
  Calculator, 
  Award, 
  Zap, 
  Sparkles,
  TrendingUp,
  BrainCircuit,
  Bookmark,
  Calendar
} from 'lucide-react';
import { StudyPlanTarget, ExamAttempt, Room, OneLiner } from '../types';
import { PRESET_ROOMS } from '../data/rooms';

interface DashboardPageProps {
  studyTargets: StudyPlanTarget;
  history: ExamAttempt[];
  onSelectRoom: (room: Room) => void;
  onNavigateTab: (tab: string) => void;
  onViewAttempt: (attempt: ExamAttempt) => void;
  oneLiners: OneLiner[];
  weakTopics: { topic: string; total: number; correct: number; accuracy: number }[];
  onStartRemedialTest: (topics: string[]) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  studyTargets,
  history,
  onSelectRoom,
  onNavigateTab,
  onViewAttempt,
  oneLiners,
  weakTopics,
  onStartRemedialTest,
}) => {
  const [dailyQuoteIndex] = useState(() => Math.floor(Math.random() * (oneLiners.length || 1)));
  const dailyOneLiner = oneLiners[dailyQuoteIndex] || null;

  // Calculate overall stats
  const totalQuestionsPracticed = history.reduce((sum, h) => sum + h.totalQuestions, 0);
  const totalCorrect = history.reduce((sum, h) => sum + h.correctCount, 0);
  const overallAccuracy = totalQuestionsPracticed > 0 
    ? Math.round((totalCorrect / totalQuestionsPracticed) * 100) 
    : 0;

  const targetProgress = Math.min(100, Math.round((studyTargets.completedQuestionsToday / (studyTargets.dailyQuestionTarget || 1)) * 100));

  // Determine top 2 weak topics that need urgent attention
  const activeFocusTopics = weakTopics.length > 0 
    ? weakTopics.slice(0, 3) 
    : studyTargets.focusTopics.slice(0, 3).map(t => ({ topic: t, accuracy: 50, total: 5, correct: 2 }));

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 via-teal-900 to-slate-900 text-white p-6 sm:p-8 shadow-xl shadow-emerald-950/20 border border-emerald-800/40">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-20 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>TNPSC {studyTargets.targetExam} இலக்கு 2026</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight tamil-font leading-snug">
              வணக்கம் தேர்வரே! உங்கள் வெற்றிப் பயணம் தொடர்கிறது
            </h1>
            <p className="mt-2 text-sm sm:text-base text-emerald-100/90 leading-relaxed">
              6 முதல் 12-ஆம் வகுப்பு சமச்சீர் பாடத்திட்டம் & முந்தைய ஆண்டு வினாக்கள் அடிப்படையில் வடிவமைக்கப்பட்ட பிரத்யேக பயிற்சித் தளம்.
            </p>
            
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                onClick={() => onSelectRoom(PRESET_ROOMS[0])}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-sm transition-all shadow-lg shadow-emerald-500/25 flex items-center gap-2 active:scale-95"
              >
                <span>பொதுத்தமிழ் தேர்வு தொடங்கு</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigateTab('rooms')}
                className="bg-white/10 hover:bg-white/15 text-white font-medium px-4 py-2.5 rounded-xl text-sm transition-all border border-white/20 flex items-center gap-2"
              >
                <span>அனைத்து அரங்கங்கள்</span>
              </button>
            </div>
          </div>

          {/* Quick Target Progress Widget in Hero */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/15 min-w-[260px] shadow-lg">
            <div className="flex items-center justify-between text-xs font-semibold text-emerald-200 mb-2">
              <span className="flex items-center gap-1.5">
                <Target className="w-4 h-4 text-emerald-400" />
                இன்றைய இலக்கு (Today's Goal)
              </span>
              <span>{targetProgress}%</span>
            </div>
            <div className="text-2xl font-black text-white">
              {studyTargets.completedQuestionsToday} <span className="text-sm font-normal text-emerald-200">/ {studyTargets.dailyQuestionTarget} வினாக்கள்</span>
            </div>
            
            <div className="w-full bg-white/20 rounded-full h-2.5 mt-3 overflow-hidden">
              <div 
                className="bg-gradient-to-r from-emerald-400 to-teal-300 h-full rounded-full transition-all duration-500"
                style={{ width: `${targetProgress}%` }}
              />
            </div>
            <p className="text-[11px] text-emerald-200/80 mt-2">
              {studyTargets.completedQuestionsToday >= studyTargets.dailyQuestionTarget 
                ? '🎉 இன்றைய இலக்கை எட்டிவிட்டீர்கள்!' 
                : `இன்னும் ${studyTargets.dailyQuestionTarget - studyTargets.completedQuestionsToday} வினாக்கள் மீதமுள்ளது.`}
            </p>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">பயிற்சி செய்தவை</p>
            <p className="text-2xl font-black text-slate-900">{totalQuestionsPracticed}</p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">மொத்த வினாக்கள்</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">சராசரி துல்லியம்</p>
            <p className="text-2xl font-black text-slate-900">{overallAccuracy}%</p>
            <p className="text-[11px] text-teal-600 font-semibold mt-0.5">Accuracy Rate</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Flame className="w-6 h-6 fill-amber-500" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">தொடர் பயிற்சி</p>
            <p className="text-2xl font-black text-slate-900">{studyTargets.streakDays} நாட்கள்</p>
            <p className="text-[11px] text-amber-600 font-semibold mt-0.5">Active Streak 🔥</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">எழுதிய தேர்வுகள்</p>
            <p className="text-2xl font-black text-slate-900">{history.length}</p>
            <p className="text-[11px] text-purple-600 font-semibold mt-0.5">Completed Mocks</p>
          </div>
        </div>
      </div>

      {/* 🚨 Weak Topic Diagnostic / Focus Recommendation Banner */}
      <div className="bg-gradient-to-r from-rose-50 via-amber-50 to-orange-50 border border-rose-200/80 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-md shadow-rose-500/20">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tamil-font">
                கவனம் செலுத்த வேண்டிய தலைப்புகள் (Priority Focus Areas)
              </h3>
              <p className="text-xs text-slate-600">
                கடந்த தேர்வு முடிவுகளின் அடிப்படையில் உங்கள் மதிப்பெண்ணை உயர்த்த இந்த பகுதிகளில் கூடுதல் கவனம் தேவை.
              </p>
            </div>
          </div>

          <button
            onClick={() => onStartRemedialTest(activeFocusTopics.map(t => t.topic))}
            className="self-start sm:self-auto bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md shadow-rose-600/20 flex items-center gap-2 active:scale-95 transition-all"
          >
            <BrainCircuit className="w-4 h-4" />
            <span>பலவீனப் பகுதிகளில் 100 வினா பயிற்சி தேர்வு</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {activeFocusTopics.map((item, idx) => (
            <div key={idx} className="bg-white rounded-xl p-3.5 border border-rose-100 shadow-xs flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">
                  {item.accuracy < 60 ? '🚨 தீவிரம் தேவை' : '⚠️ மீள்பார்வை'}
                </span>
                <p className="font-bold text-sm text-slate-900 mt-1 truncate max-w-[180px]">{item.topic}</p>
                <p className="text-xs text-slate-500">துல்லியம்: <span className="font-semibold text-rose-600">{item.accuracy}%</span></p>
              </div>
              <button
                onClick={() => onStartRemedialTest([item.topic])}
                className="p-2 rounded-lg bg-slate-50 hover:bg-rose-50 text-slate-600 hover:text-rose-600 transition-colors"
                title="இந்த தலைப்பில் வினாடி வினா எடு"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Featured Exam Rooms */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight tamil-font">
              பிரதான தேர்வு அரங்கங்கள் (Featured Test Rooms)
            </h2>
            <p className="text-xs text-slate-500">பாடவாரியாகப் பிரிக்கப்பட்ட சிறப்பு தேர்வு அறைகள்</p>
          </div>
          <button
            onClick={() => onNavigateTab('rooms')}
            className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 group"
          >
            <span>அனைத்து அரங்கங்கள் காண்க</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {PRESET_ROOMS.slice(0, 4).map((room) => {
            const iconMap: { [key: string]: any } = {
              BookOpen,
              Landmark,
              Calculator,
              Flame,
              Award,
              Zap
            };
            const IconComponent = iconMap[room.icon] || BookOpen;

            return (
              <div 
                key={room.id}
                onClick={() => onSelectRoom(room)}
                className="group bg-white rounded-2xl p-5 border border-slate-200 hover:border-emerald-500/60 shadow-xs hover:shadow-lg hover:shadow-emerald-500/5 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:scale-105 group-hover:bg-emerald-600 group-hover:text-white transition-all">
                      <IconComponent className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 group-hover:bg-emerald-100 group-hover:text-emerald-800 transition-colors">
                      {room.badge}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-slate-900 group-hover:text-emerald-700 transition-colors text-base tamil-font line-clamp-1">
                    {room.title_tamil}
                  </h3>
                  <p className="text-xs text-slate-400 font-medium mb-2">{room.title}</p>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {room.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-700">{room.questionCount} வினாக்கள்</span>
                    <span>•</span>
                    <span>{room.durationMinutes} நிமிடம்</span>
                  </div>
                  <span className="text-emerald-600 font-bold flex items-center gap-0.5 group-hover:translate-x-1 transition-transform">
                    <span>தொடங்கு</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two Column Section: Recent Tests & Daily One-Liner */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Test History (2 Cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base text-slate-900 tamil-font">
                சமீபத்திய தேர்வு வரலாறு (Recent Attempts)
              </h3>
              <p className="text-xs text-slate-500">உங்கள் முந்தைய தேர்வுகளின் முடிவுகள் மற்றும் திருத்தங்கள்</p>
            </div>
            <button
              onClick={() => onNavigateTab('history')}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800"
            >
              முழு வரலாறு
            </button>
          </div>

          {history.length === 0 ? (
            <div className="text-center py-10 px-4 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <Award className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">இன்னும் தேர்வுகள் எழுதப்படவில்லை</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                முதல் தேர்வை தொடங்கி உங்கள் தயாரிப்பு நிலையை சரிபாருங்கள்!
              </p>
              <button
                onClick={() => onSelectRoom(PRESET_ROOMS[0])}
                className="mt-4 bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-sm hover:bg-emerald-700 transition-colors"
              >
                தேர்வு எழுத தொடங்குக
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {history.slice(0, 4).map((attempt) => (
                <div
                  key={attempt.id}
                  onClick={() => onViewAttempt(attempt)}
                  className="p-3.5 rounded-xl border border-slate-100 hover:border-slate-300 hover:bg-slate-50/80 transition-all cursor-pointer flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${
                      attempt.accuracy >= 75 
                        ? 'bg-emerald-100 text-emerald-800' 
                        : attempt.accuracy >= 50 
                        ? 'bg-amber-100 text-amber-800' 
                        : 'bg-rose-100 text-rose-800'
                    }`}>
                      {attempt.score}/{attempt.totalQuestions}
                    </div>
                    <div>
                      <p className="font-bold text-sm text-slate-900 tamil-font leading-tight">
                        {attempt.roomTitleTamil}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                        <Calendar className="w-3 h-3" />
                        <span>{new Date(attempt.date).toLocaleDateString('ta-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                        <span>•</span>
                        <span>{Math.round(attempt.timeSpentSeconds / 60)} நிமிடம்</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-extrabold ${
                        attempt.accuracy >= 75 
                          ? 'bg-emerald-50 text-emerald-700' 
                          : attempt.accuracy >= 50 
                          ? 'bg-amber-50 text-amber-700' 
                          : 'bg-rose-50 text-rose-700'
                      }`}>
                        {attempt.accuracy}%
                      </span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Daily One-Liner Card (1 Col) */}
        <div className="bg-gradient-to-br from-teal-800 to-emerald-950 text-white rounded-2xl p-6 shadow-md flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-white/10 text-emerald-200 border border-white/10 flex items-center gap-1.5">
                <Bookmark className="w-3 h-3" />
                இன்றைய ஒருவரி குறிப்பு
              </span>
              <span className="text-xs text-emerald-300/70 font-semibold">TNPSC Flash Note</span>
            </div>

            {dailyOneLiner ? (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-emerald-300 uppercase tracking-wider">
                  {dailyOneLiner.topic}
                </p>
                <blockquote className="text-base font-bold tamil-font leading-relaxed text-emerald-50">
                  "{dailyOneLiner.statement}"
                </blockquote>
                <div className="p-3 rounded-xl bg-white/10 text-xs text-emerald-100/90 border border-white/10">
                  <span className="font-bold text-white">முக்கிய விடை: </span>
                  <span className="font-extrabold text-amber-300">{dailyOneLiner.key_term}</span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-emerald-200">ஒருவரி குறிப்புகள் தயாராகின்றன...</p>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-white/10">
            <button
              onClick={() => onNavigateTab('vault')}
              className="w-full bg-white/15 hover:bg-white/20 text-white text-xs font-bold py-2.5 rounded-xl border border-white/20 transition-all flex items-center justify-center gap-2"
            >
              <span>520+ ஒருவரி குறிப்புகளைப் படிக்க</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
