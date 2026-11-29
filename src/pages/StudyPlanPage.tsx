import React, { useState } from 'react';
import { 
  Target, 
  Calendar, 
  CheckSquare, 
  Square, 
  Flame, 
  TrendingUp, 
  BrainCircuit, 
  Sparkles, 
  Save, 
  Plus, 
  CheckCircle2, 
  BookOpen, 
  Award,
  ArrowRight
} from 'lucide-react';
import { StudyPlanTarget } from '../types';

interface StudyPlanPageProps {
  studyTargets: StudyPlanTarget;
  onUpdateTargets: (targets: StudyPlanTarget) => void;
  onStartRemedialTest: (topics: string[]) => void;
  onNavigateTab: (tab: string) => void;
}

export const StudyPlanPage: React.FC<StudyPlanPageProps> = ({
  studyTargets,
  onUpdateTargets,
  onStartRemedialTest,
  onNavigateTab,
}) => {
  const [dailyQTarget, setDailyQTarget] = useState<number>(studyTargets.dailyQuestionTarget);
  const [weeklyTestTarget, setWeeklyTestTarget] = useState<number>(studyTargets.weeklyTestsTarget);
  const [targetExam, setTargetExam] = useState<string>(studyTargets.targetExam);
  const [targetDate, setTargetDate] = useState<string>(studyTargets.targetExamDate || '2026-12-15');
  const [newFocusInput, setNewFocusInput] = useState<string>('');
  const [showSavedToast, setShowSavedToast] = useState(false);

  // Roadmap completion state saved in localStorage
  const [roadmapChecked, setRoadmapChecked] = useState<{ [key: string]: boolean }>(() => {
    try {
      const saved = localStorage.getItem('tnpsc_roadmap_progress');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const toggleRoadmapItem = (id: string) => {
    const updated = { ...roadmapChecked, [id]: !roadmapChecked[id] };
    setRoadmapChecked(updated);
    localStorage.setItem('tnpsc_roadmap_progress', JSON.stringify(updated));
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: StudyPlanTarget = {
      ...studyTargets,
      dailyQuestionTarget: Number(dailyQTarget),
      weeklyTestsTarget: Number(weeklyTestTarget),
      targetExam: targetExam as any,
      targetExamDate: targetDate,
    };
    onUpdateTargets(updated);
    setShowSavedToast(true);
    setTimeout(() => setShowSavedToast(false), 2500);
  };

  const handleAddFocusTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFocusInput.trim()) return;
    const current = new Set(studyTargets.focusTopics);
    current.add(newFocusInput.trim());
    const updated = {
      ...studyTargets,
      focusTopics: Array.from(current),
    };
    onUpdateTargets(updated);
    setNewFocusInput('');
  };

  const handleRemoveFocusTopic = (topic: string) => {
    const updated = {
      ...studyTargets,
      focusTopics: studyTargets.focusTopics.filter(t => t !== topic),
      masteredTopics: [...studyTargets.masteredTopics, topic],
    };
    onUpdateTargets(updated);
  };

  // Days left calculation
  const today = new Date();
  const examD = new Date(targetDate);
  const diffTime = examD.getTime() - today.getTime();
  const daysLeft = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

  const roadmapWeeks = [
    {
      week: 'வாரம் 1 (Week 1)',
      title: 'பொதுத்தமிழ் அடித்தளம் & இலக்கணம்',
      color: 'border-emerald-500 bg-emerald-50/40',
      items: [
        { id: 'w1_1', text: 'பகுதி (அ) - 6 முதல் 10-ஆம் வகுப்பு தமிழ் இலக்கணம் & சொல் வகைகள்' },
        { id: 'w1_2', text: 'பகுதி (ஆ) - திருக்குறள் (அறத்துப்பால், பொருட்பால் முக்கிய அதிகாரங்கள்)' },
        { id: 'w1_3', text: 'பகுதி (இ) - பாரதியார், பாரதிதாசன், நாமக்கல் கவிஞர் குறிப்புகள்' },
        { id: 'w1_4', text: 'பொதுத்தமிழ் அரங்கில் 3 மாதிரித் தேர்வுகள் முடித்தல்' },
      ]
    },
    {
      week: 'வாரம் 2 (Week 2)',
      title: 'இந்திய ஆட்சியியல் & அலகு 8 (Tamil Society)',
      color: 'border-teal-500 bg-teal-50/40',
      items: [
        { id: 'w2_1', text: 'இந்திய அரசியலமைப்பு உருவாக்கம், முகவுரை & அடிப்படை உரிமைகள்' },
        { id: 'w2_2', text: 'அலகு 8: சங்ககால தொல்லியல் சான்றுகள் (கீழடி, கொடுமணல், ஆதிச்சநல்லூர்)' },
        { id: 'w2_3', text: 'மத்திய - மாநில அரசு நிர்வாகம் & நாடாளுமன்ற முறை' },
        { id: 'w2_4', text: 'Unit-8 & Polity சிறப்பு அரங்கில் 40 வினாக்கள் பயிற்சி' },
      ]
    },
    {
      week: 'வாரம் 3 (Week 3)',
      title: 'கணிதம் & திறனறிதல் (Maths & Aptitude)',
      color: 'border-amber-500 bg-amber-50/40',
      items: [
        { id: 'w3_1', text: 'மீ.பொ.வ (HCF) மற்றும் மீ.பொ.ம (LCM) சூத்திரங்கள் & கணக்குகள்' },
        { id: 'w3_2', text: 'சதவீதம் (Percentage), விகிதம் மற்றும் விகிதாச்சாரம் (Ratio)' },
        { id: 'w3_3', text: 'தனிவட்டி மற்றும் கூட்டுவட்டி (Simple & Compound Interest)' },
        { id: 'w3_4', text: 'சுருக்குதல் (Simplification) & எண் தொடர்கள் பயிற்சி வினாக்கள்' },
      ]
    },
    {
      week: 'வாரம் 4 (Week 4)',
      title: 'வரலாறு, பொருளாதாரம், அலகு 9 & முழு மாதிரித் தேர்வுகள்',
      color: 'border-purple-500 bg-purple-50/40',
      items: [
        { id: 'w4_1', text: 'சிந்துவெளி நாகரிகம், குப்தர்கள், முகலாயர்கள் & தென்னிந்திய வரலாறு' },
        { id: 'w4_2', text: 'இந்தியப் பொருளாதாரம் & ஐந்தாண்டுத் திட்டங்கள், நிதி ஆயோக்' },
        { id: 'w4_3', text: 'அலகு 9: தமிழகத்தின் சமூகநீதி இயக்கங்கள் & அரசு நலத்திட்டங்கள்' },
        { id: 'w4_4', text: '2 முழு மாதிரித் தேர்வுகள் (Grand Full Mock Room) எழுதி பகுப்பாய்வு செய்தல்' },
      ]
    }
  ];

  const totalRoadmapItems = roadmapWeeks.reduce((acc, w) => acc + w.items.length, 0);
  const completedRoadmapCount = Object.values(roadmapChecked).filter(Boolean).length;
  const roadmapProgressPct = Math.round((completedRoadmapCount / (totalRoadmapItems || 1)) * 100);

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight tamil-font">
          படிப்புத் திட்டம் & இலக்குகள் அமைவு (Study Plan & Targets)
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          தினசரி பயிற்சி இலக்குகளை நிர்ணயித்து, பலவீனப் பகுதிகளைக் கண்காணித்து, 30-நாள் பாடத்திட்டத்தை முடிக்கவும்.
        </p>
      </div>

      {/* Target Setting Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Setup Targets Form (2 Cols) */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base tamil-font">
                  இலக்கு நிர்ணயம் (Set Your Study Targets)
                </h3>
                <p className="text-xs text-slate-500">தினசரி மற்றும் வாராந்திர இலக்குகளை மாற்றி அமைத்துக் கொள்ளவும்.</p>
              </div>
            </div>

            {showSavedToast && (
              <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full animate-bounce">
                <CheckCircle2 className="w-3.5 h-3.5" /> சேமிக்கப்பட்டது!
              </span>
            )}
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  இலக்குத் தேர்வு (Target TNPSC Exam)
                </label>
                <select
                  value={targetExam}
                  onChange={(e) => setTargetExam(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  <option value="Group 4">TNPSC Group 4 (VAO & Typist)</option>
                  <option value="Group 2/2A">TNPSC Group 2 & 2A (Services)</option>
                  <option value="Group 1">TNPSC Group 1 (Deputy Collector / DSP)</option>
                  <option value="VAO">Village Administrative Officer (VAO)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  தேர்வு தேதி (Target Exam Date)
                </label>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  தினசரி பயிற்சி வினாக்கள் இலக்கு (Daily Target Questions)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="5"
                    value={dailyQTarget}
                    onChange={(e) => setDailyQTarget(Number(e.target.value))}
                    className="flex-1 accent-emerald-600"
                  />
                  <span className="w-16 px-2 py-1 text-center bg-slate-100 rounded-lg text-sm font-bold text-slate-800">
                    {dailyQTarget}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  வாராந்திர மாதிரித் தேர்வுகள் (Weekly Mocks)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="1"
                    value={weeklyTestTarget}
                    onChange={(e) => setWeeklyTestTarget(Number(e.target.value))}
                    className="flex-1 accent-emerald-600"
                  />
                  <span className="w-16 px-2 py-1 text-center bg-slate-100 rounded-lg text-sm font-bold text-slate-800">
                    {weeklyTestTarget}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-md shadow-emerald-600/20 active:scale-95 transition-all flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>இலக்குகளைச் சேமி (Save Targets)</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right: Days Countdown & Streak Widget (1 Col) */}
        <div className="bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 text-white rounded-3xl p-6 sm:p-7 shadow-lg flex flex-col justify-between border border-teal-900/60">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-teal-500/20 text-teal-300 border border-teal-400/30">
                தேர்வுக்கு இன்னும்
              </span>
              <Calendar className="w-4 h-4 text-teal-300" />
            </div>

            <div className="text-center py-4">
              <span className="text-5xl sm:text-6xl font-black text-teal-300 tracking-tight">
                {daysLeft}
              </span>
              <span className="block text-xs text-slate-300 font-semibold uppercase tracking-wider mt-1">
                நாட்கள் மீதமுள்ளன (Days Remaining)
              </span>
            </div>

            <div className="mt-4 p-3.5 rounded-2xl bg-white/10 border border-white/10 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-300">இன்றைய வினாக்கள்:</span>
                <span className="font-extrabold text-white">
                  {studyTargets.completedQuestionsToday} / {studyTargets.dailyQuestionTarget}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-300">வாராந்திர தேர்வுகள்:</span>
                <span className="font-extrabold text-white">
                  {studyTargets.completedTestsThisWeek} / {studyTargets.weeklyTestsTarget}
                </span>
              </div>
              <div className="flex items-center justify-between text-amber-300 font-semibold">
                <span>தொடர் நாள் (Streak):</span>
                <span>🔥 {studyTargets.streakDays} நாட்கள்</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => onNavigateTab('rooms')}
            className="mt-6 w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs py-2.5 rounded-xl transition-all shadow-md active:scale-98 flex items-center justify-center gap-1.5"
          >
            <span>இன்றைய பயிற்சியை தொடங்கு</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Focus Topics Section */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900 tamil-font">
              உங்கள் முக்கிய கவனத் தலைப்புகள் (Active Priority Focus Topics)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              தேர்வில் நீங்கள் தவறவிட்டவை அல்லது நீங்கள் கூடுதல் கவனம் செலுத்த தேர்வு செய்த தலைப்புகள்.
            </p>
          </div>

          {studyTargets.focusTopics.length > 0 && (
            <button
              onClick={() => onStartRemedialTest(studyTargets.focusTopics)}
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-xs flex items-center gap-1.5 self-start sm:self-auto"
            >
              <BrainCircuit className="w-3.5 h-3.5" />
              <span>இத்தலைப்புகளில் சிறப்பு தேர்வு எடு</span>
            </button>
          )}
        </div>

        {/* Focus pills */}
        <div className="flex flex-wrap items-center gap-2">
          {studyTargets.focusTopics.length === 0 ? (
            <p className="text-xs text-slate-400 italic">தற்போது பலவீனத் தலைப்புகள் ஏதுமில்லை. புதிய தலைப்பைச் சேர்க்கவும்.</p>
          ) : (
            studyTargets.focusTopics.map((topic, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold"
              >
                <span>🚨 {topic}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveFocusTopic(topic)}
                  className="text-rose-400 hover:text-rose-700 ml-1 font-black"
                  title="முடித்ததாகக் குறி (Mark as Mastered)"
                >
                  ✕
                </button>
              </span>
            ))
          )}
        </div>

        {/* Add custom focus topic input */}
        <form onSubmit={handleAddFocusTopic} className="flex items-center gap-2 max-w-md">
          <input
            type="text"
            placeholder="எ.கா. அலகு 8 திருக்குறள், HCF/LCM"
            value={newFocusInput}
            onChange={(e) => setNewFocusInput(e.target.value)}
            className="flex-1 px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>சேர் (Add)</span>
          </button>
        </form>

        {/* Mastered topics list */}
        {studyTargets.masteredTopics.length > 0 && (
          <div className="pt-4 border-t border-slate-100">
            <h4 className="text-xs font-bold text-emerald-800 mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>ஆளுமை பெற்ற தலைப்புகள் (Mastered Topics):</span>
            </h4>
            <div className="flex flex-wrap gap-2">
              {studyTargets.masteredTopics.map((m, idx) => (
                <span key={idx} className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-medium border border-emerald-200">
                  ✓ {m}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 30-Day Master Study Roadmap */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>TNPSC 30-Day Action Roadmap</span>
            </div>
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 tamil-font">
              30-நாள் விரிவான TNPSC படிப்பு அட்டவணை
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              பாடத்திட்டத்தின் அனைத்து பகுதிகளையும் முறைப்படி படித்து முடிக்க வழிகாட்டும் அட்டவணை.
            </p>
          </div>

          <div className="text-right">
            <span className="text-xs font-bold text-slate-600">Roadmap பூர்த்தி: </span>
            <span className="text-sm font-extrabold text-emerald-600">{roadmapProgressPct}%</span>
            <div className="w-32 bg-slate-100 h-2 rounded-full overflow-hidden mt-1">
              <div 
                className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                style={{ width: `${roadmapProgressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Weeks Accordion / Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {roadmapWeeks.map((w, wIdx) => (
            <div 
              key={wIdx} 
              className={`p-5 rounded-2xl border-2 ${w.color} transition-all space-y-3`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-700">
                  {w.week}
                </span>
              </div>
              <h4 className="font-extrabold text-base text-slate-900 tamil-font leading-tight">
                {w.title}
              </h4>

              <div className="space-y-2 pt-2 border-t border-slate-200/60">
                {w.items.map((item) => {
                  const isChecked = !!roadmapChecked[item.id];
                  return (
                    <div 
                      key={item.id} 
                      onClick={() => toggleRoadmapItem(item.id)}
                      className="flex items-start gap-2.5 cursor-pointer text-xs group py-1"
                    >
                      <div className="mt-0.5 text-emerald-600 shrink-0">
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 fill-emerald-600 text-white" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 group-hover:text-emerald-500" />
                        )}
                      </div>
                      <span className={`tamil-font leading-relaxed ${isChecked ? 'line-through text-slate-400 font-medium' : 'text-slate-800 font-semibold'}`}>
                        {item.text}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
