import React, { useState } from 'react';
import { 
  History, 
  Calendar, 
  Award, 
  TrendingUp, 
  Trash2, 
  ArrowRight, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  RotateCcw,
  Search,
  Filter,
  BarChart3
} from 'lucide-react';
import { ExamAttempt } from '../types';

interface ExamHistoryPageProps {
  history: ExamAttempt[];
  onViewAttempt: (attempt: ExamAttempt) => void;
  onClearHistory: () => void;
  onRetakeAttempt: (attempt: ExamAttempt) => void;
}

export const ExamHistoryPage: React.FC<ExamHistoryPageProps> = ({
  history,
  onViewAttempt,
  onClearHistory,
  onRetakeAttempt,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<'all' | 'high' | 'low'>('all');
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Aggregate stats
  const totalExams = history.length;
  const totalQuestions = history.reduce((acc, h) => acc + h.totalQuestions, 0);
  const totalCorrect = history.reduce((acc, h) => acc + h.correctCount, 0);
  const avgAccuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
  const highestScore = history.length > 0 
    ? Math.max(...history.map(h => Math.round((h.score / h.totalQuestions) * 100))) 
    : 0;

  // Filter list
  const filteredHistory = history.filter((h) => {
    const matchesSearch = 
      h.roomTitleTamil.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.roomTitle.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (!matchesSearch) return false;
    if (filterCategory === 'high') return h.accuracy >= 70;
    if (filterCategory === 'low') return h.accuracy < 60;
    return true;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight tamil-font">
            தேர்வு வரலாறு & முந்தைய முடிவுகள் (Exam History)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            நீங்கள் எழுதிய அனைத்து தேர்வுகளின் விரிவான முடிவுகள், மதிப்பெண்கள் மற்றும் விடைத்தாள்கள்.
          </p>
        </div>

        {history.length > 0 && (
          <button
            onClick={() => setShowClearConfirm(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors self-start sm:self-auto"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>வரலாற்றை அழி (Clear History)</span>
          </button>
        )}
      </div>

      {/* Aggregate KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <p className="text-xs font-medium text-slate-500">மொத்த தேர்வுகள்</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{totalExams}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Attempted Exams</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <p className="text-xs font-medium text-slate-500">பயிற்சி செய்த வினாக்கள்</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{totalQuestions}</p>
          <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">{totalCorrect} சரியான விடைகள்</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <p className="text-xs font-medium text-slate-500">சராசரி துல்லியம்</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{avgAccuracy}%</p>
          <p className="text-[11px] text-teal-600 font-semibold mt-0.5">Average Accuracy</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <p className="text-xs font-medium text-slate-500">அதிகபட்ச துல்லியம்</p>
          <p className="text-2xl font-black text-emerald-600 mt-1">{highestScore}%</p>
          <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Personal Best 🔥</p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilterCategory('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filterCategory === 'all' 
                ? 'bg-slate-900 text-white shadow-xs' 
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            அனைத்து தேர்வுகள் ({history.length})
          </button>
          <button
            onClick={() => setFilterCategory('high')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filterCategory === 'high' 
                ? 'bg-emerald-600 text-white shadow-xs' 
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            உயர் மதிப்பெண் (≥ 70%)
          </button>
          <button
            onClick={() => setFilterCategory('low')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filterCategory === 'low' 
                ? 'bg-rose-600 text-white shadow-xs' 
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            கவனம் தேவைப்பட்டவை (&lt; 60%)
          </button>
        </div>

        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="தேர்வு பெயரால் தேடுக..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800"
          />
        </div>
      </div>

      {/* History List */}
      {filteredHistory.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-xs">
          <History className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="font-bold text-slate-800 text-base tamil-font">
            தேர்வு பதிவுகள் ஏதுமில்லை
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            தேர்வு அரங்கங்களில் நுழைந்து தேர்வை முடித்தவுடன் இங்கே உங்கள் முடிவுகளும் விடைத்தாள்களும் சேமிக்கப்படும்.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredHistory.map((attempt) => {
            const isExcellent = attempt.accuracy >= 75;
            const isAverage = attempt.accuracy >= 50 && attempt.accuracy < 75;

            return (
              <div
                key={attempt.id}
                className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 hover:border-emerald-500/60 shadow-xs hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                {/* Left info */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                      isExcellent 
                        ? 'bg-emerald-100 text-emerald-800' 
                        : isAverage 
                        ? 'bg-amber-100 text-amber-800' 
                        : 'bg-rose-100 text-rose-800'
                    }`}>
                      {isExcellent ? 'வெற்றி (Excellent)' : isAverage ? 'நன்று (Good)' : 'பயிற்சி தேவை (Needs Focus)'}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      {new Date(attempt.date).toLocaleDateString('ta-IN', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold text-slate-900 tamil-font leading-snug">
                    {attempt.roomTitleTamil}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">{attempt.roomTitle}</p>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-1">
                    <span className="flex items-center gap-1 font-semibold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {attempt.correctCount} சரி
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-rose-600">
                      <XCircle className="w-3.5 h-3.5" /> {attempt.incorrectCount} தவறு
                    </span>
                    <span className="flex items-center gap-1 text-slate-500">
                      <HelpCircle className="w-3.5 h-3.5" /> {attempt.skippedCount} விடுபட்டவை
                    </span>
                    <span>•</span>
                    <span className="text-slate-500 font-mono">
                      நேரம்: {Math.round(attempt.timeSpentSeconds / 60)} நிமிடம்
                    </span>
                  </div>
                </div>

                {/* Right Actions & Score */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100 gap-3">
                  <div className="text-left sm:text-right">
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-black text-slate-900">{attempt.score}</span>
                      <span className="text-xs font-semibold text-slate-400">/ {attempt.totalQuestions}</span>
                    </div>
                    <span className={`text-xs font-extrabold ${
                      isExcellent ? 'text-emerald-600' : isAverage ? 'text-amber-600' : 'text-rose-600'
                    }`}>
                      {attempt.accuracy}% துல்லியம்
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onRetakeAttempt(attempt)}
                      className="p-2 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                      title="மீண்டும் தேர்வு எழுது"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => onViewAttempt(attempt)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-xs flex items-center gap-1.5 transition-all active:scale-95"
                    >
                      <span>விடைத்தாள் காண்க</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Modal to Clear History */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="font-extrabold text-slate-900 text-lg tamil-font">
              தேர்வு வரலாற்றை அழிக்கவா?
            </h3>
            <p className="text-xs text-slate-500 mt-2">
              இதுவரை சேமிக்கப்பட்ட அனைத்து தேர்வு முடிவுகளும் விடைத்தாள்களும் நிரந்தரமாக நீக்கப்படும்.
            </p>

            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-2 text-xs font-bold text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
              >
                ரத்து (Cancel)
              </button>
              <button
                onClick={() => {
                  onClearHistory();
                  setShowClearConfirm(false);
                }}
                className="flex-1 py-2 text-xs font-bold text-white bg-rose-600 rounded-xl hover:bg-rose-700 shadow-md transition-colors"
              >
                அழி (Confirm Delete)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
