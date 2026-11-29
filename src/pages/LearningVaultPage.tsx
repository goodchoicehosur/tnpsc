import React, { useState } from 'react';
import { 
  BookOpenCheck, 
  Search, 
  Star, 
  Bookmark, 
  Layers, 
  List, 
  ArrowLeft, 
  ArrowRight, 
  Shuffle, 
  CheckCircle2, 
  Copy, 
  Sparkles,
  Zap
} from 'lucide-react';
import { OneLiner } from '../types';

interface LearningVaultPageProps {
  oneLiners: OneLiner[];
  starredIds: string[];
  onToggleStar: (id: string) => void;
  onStartCategoryTest: (subject: string) => void;
}

export const LearningVaultPage: React.FC<LearningVaultPageProps> = ({
  oneLiners,
  starredIds,
  onToggleStar,
  onStartCategoryTest,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'list' | 'flashcard'>('list');
  const [flashcardIndex, setFlashcardIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Filter one-liners
  const filteredList = oneLiners.filter((item) => {
    if (selectedSubject === 'starred') {
      if (!starredIds.includes(item.id)) return false;
    } else if (selectedSubject !== 'all' && item.subject !== selectedSubject) {
      return false;
    }

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.statement.toLowerCase().includes(q) ||
      item.key_term.toLowerCase().includes(q) ||
      item.topic.toLowerCase().includes(q) ||
      item.subject_tamil.toLowerCase().includes(q)
    );
  });

  const handleCopy = (item: OneLiner) => {
    navigator.clipboard.writeText(`${item.statement}`);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const currentFlashcard = filteredList[flashcardIndex] || null;

  const handleNextFlashcard = () => {
    setIsFlipped(false);
    setFlashcardIndex((prev) => (prev + 1) % (filteredList.length || 1));
  };

  const handlePrevFlashcard = () => {
    setIsFlipped(false);
    setFlashcardIndex((prev) => (prev - 1 + filteredList.length) % (filteredList.length || 1));
  };

  const handleShuffle = () => {
    setIsFlipped(false);
    const randomIdx = Math.floor(Math.random() * (filteredList.length || 1));
    setFlashcardIndex(randomIdx);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-100 text-teal-800 text-xs font-bold mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>520+ TNPSC ஒருவரி வினா-விடை வங்கி</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight tamil-font">
            கற்றல் & ஒருவரி குறிப்புகள் அரங்கம் (Learning Vault)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            தேர்வுக்கு முன் விரைவாக நினைவுகூர உதவும் ஒருவரித் தகவல்கள் மற்றும் Interactive Flashcards.
          </p>
        </div>

        {/* View mode toggle */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start sm:self-auto border border-slate-200">
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="w-4 h-4" />
            <span>பட்டியல் (List View)</span>
          </button>
          <button
            onClick={() => {
              setViewMode('flashcard');
              setFlashcardIndex(0);
              setIsFlipped(false);
            }}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'flashcard' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>நினைவு அட்டைகள் (Flashcards)</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {[
            { id: 'all', label: 'அனைத்தும்', count: oneLiners.length },
            { id: 'General Tamil', label: 'பொதுத்தமிழ்', count: oneLiners.filter(x => x.subject === 'General Tamil').length },
            { id: 'General Studies', label: 'பொது அறிவு (GS)', count: oneLiners.filter(x => x.subject === 'General Studies').length },
            { id: 'starred', label: '⭐ சேமித்தவை', count: starredIds.length },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                setSelectedSubject(cat.id);
                setFlashcardIndex(0);
                setIsFlipped(false);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                selectedSubject === cat.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span className="tamil-font">{cat.label}</span>
              <span className="opacity-70 text-[10px]">({cat.count})</span>
            </button>
          ))}
        </div>

        <div className="relative min-w-[260px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="சொல், ஆசிரியர், தலைப்பால் தேடுக..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800"
          />
        </div>
      </div>

      {/* FLASHCARD MODE */}
      {viewMode === 'flashcard' && (
        <div className="max-w-2xl mx-auto space-y-6">
          {filteredList.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200">
              <p className="text-slate-500 text-sm">தேர்வுக்குரிய குறிப்புகள் கிடைக்கவில்லை.</p>
            </div>
          ) : (
            <>
              {/* Counter & Controls */}
              <div className="flex items-center justify-between text-xs text-slate-500 px-2">
                <span className="font-bold">
                  அட்டை {flashcardIndex + 1} / {filteredList.length}
                </span>
                <button
                  onClick={handleShuffle}
                  className="flex items-center gap-1 px-3 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl font-bold text-slate-700 transition-colors"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>கலக்கு (Shuffle)</span>
                </button>
              </div>

              {/* 3D Flip Card */}
              <div
                onClick={() => setIsFlipped(!isFlipped)}
                className="cursor-pointer min-h-[300px] perspective-1000"
              >
                <div className={`relative w-full min-h-[300px] rounded-3xl p-8 transition-all duration-300 shadow-md flex flex-col justify-between ${
                  isFlipped 
                    ? 'bg-gradient-to-br from-emerald-900 to-teal-950 text-white border-2 border-emerald-500' 
                    : 'bg-white text-slate-900 border-2 border-slate-200 hover:border-emerald-500'
                }`}>
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className={`text-[10px] font-extrabold px-3 py-1 rounded-full ${
                        isFlipped ? 'bg-white/20 text-emerald-200' : 'bg-emerald-50 text-emerald-800'
                      }`}>
                        {currentFlashcard.subject_tamil} • {currentFlashcard.topic}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleStar(currentFlashcard.id);
                        }}
                        className="p-1 rounded-lg hover:bg-white/10"
                      >
                        <Star className={`w-5 h-5 ${starredIds.includes(currentFlashcard.id) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                      </button>
                    </div>

                    <div className="py-6">
                      {!isFlipped ? (
                        <div>
                          <p className="text-xs uppercase tracking-wider text-slate-400 font-bold mb-2">வினா / கூற்று (Front)</p>
                          <h3 className="text-xl font-extrabold tamil-font leading-relaxed">
                            {currentFlashcard.statement.split('—')[0].split(':')[0]}
                          </h3>
                          <p className="text-xs text-emerald-600 font-bold mt-4 animate-pulse">
                            👆 விடையைக் காண அட்டையைத் தொடவும் (Tap to Flip)
                          </p>
                        </div>
                      ) : (
                        <div>
                          <p className="text-xs uppercase tracking-wider text-emerald-300 font-bold mb-2">சரியான விடை (Revealed Answer)</p>
                          <h3 className="text-2xl font-black text-amber-300 tamil-font leading-snug mb-3">
                            {currentFlashcard.key_term}
                          </h3>
                          <p className="text-sm text-emerald-100/90 tamil-font leading-relaxed">
                            {currentFlashcard.statement}
                          </p>
                          <p className="text-xs text-emerald-300/80 mt-4 italic">
                            {currentFlashcard.notes}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-[11px] opacity-60 text-right">
                    <span>{isFlipped ? 'மீண்டும் திருப்ப தொடவும்' : 'விடை பார்க்க தொடவும்'}</span>
                  </div>
                </div>
              </div>

              {/* Navigation Buttons */}
              <div className="flex items-center justify-between gap-4">
                <button
                  onClick={handlePrevFlashcard}
                  className="flex-1 py-3 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs sm:text-sm rounded-2xl flex items-center justify-center gap-2 transition-all"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>முந்தைய அட்டை</span>
                </button>
                <button
                  onClick={handleNextFlashcard}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm rounded-2xl flex items-center justify-center gap-2 shadow-sm transition-all"
                >
                  <span>அடுத்த அட்டை</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* LIST VIEW MODE */}
      {viewMode === 'list' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredList.length === 0 ? (
            <div className="col-span-2 bg-white rounded-3xl p-12 text-center border border-slate-200">
              <p className="text-slate-500 text-sm">தேர்வுக்குரிய குறிப்புகள் கிடைக்கவில்லை.</p>
            </div>
          ) : (
            filteredList.map((item) => {
              const isStarred = starredIds.includes(item.id);

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-emerald-500/60 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3 text-xs">
                      <span className="font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800">
                        {item.subject_tamil}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleCopy(item)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                          title="நகலெடு (Copy)"
                        >
                          {copiedId === item.id ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => onToggleStar(item.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-50 transition-colors"
                          title="முக்கியமானது என குறி (Star)"
                        >
                          <Star className={`w-4 h-4 ${isStarred ? 'fill-amber-400 text-amber-400' : ''}`} />
                        </button>
                      </div>
                    </div>

                    <h4 className="font-bold text-slate-900 text-sm sm:text-base tamil-font leading-relaxed mb-3">
                      {item.statement}
                    </h4>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium truncate max-w-[200px]">
                      {item.topic}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 font-extrabold text-emerald-900">
                      {item.key_term}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
