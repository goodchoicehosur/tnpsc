import React, { useState } from 'react';
import { 
  BookOpen, 
  Landmark, 
  Calculator, 
  Flame, 
  Award, 
  Zap, 
  Plus, 
  Hash, 
  Timer, 
  HelpCircle, 
  ArrowRight,
  ShieldCheck,
  Search,
  FileText
} from 'lucide-react';
import { Room } from '../types';
import { PRESET_ROOMS } from '../data/rooms';

interface RoomsPageProps {
  onSelectRoom: (room: Room) => void;
  customRooms: Room[];
  sharedRooms?: Room[];
  onSaveCustomRoom: (room: Room) => void;
}

export const RoomsPage: React.FC<RoomsPageProps> = ({
  onSelectRoom,
  customRooms,
  sharedRooms = [],
  onSaveCustomRoom,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');

  // Form state for creating custom room
  const [newRoomTitle, setNewRoomTitle] = useState('');
  const [newRoomTitleTamil, setNewRoomTitleTamil] = useState('');
  const [newRoomSubject, setNewRoomSubject] = useState<'All' | 'General Tamil' | 'General Studies' | 'Aptitude & Mental Ability'>('All');
  const [newRoomQCount, setNewRoomQCount] = useState<number>(100);
  const [newRoomDuration, setNewRoomDuration] = useState<number>(90);

  const allRooms = [...sharedRooms, ...customRooms, ...PRESET_ROOMS];

  // Filtering
  const filteredRooms = allRooms.filter((r) => {
    const matchesCategory = 
      activeCategory === 'all' ||
      (activeCategory === 'custom' && r.category === 'custom') ||
      r.category === activeCategory;
    
    const matchesSearch = 
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.title_tamil.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.roomCode && r.roomCode.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCategory && matchesSearch;
  });

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const generatedCode = `TNPSC-${Math.floor(1000 + Math.random() * 9000)}`;
    const created: Room = {
      id: `custom-${Date.now()}`,
      title: newRoomTitle || 'Custom Challenge Room',
      title_tamil: newRoomTitleTamil || 'தனிப்பயன் சவால் அரங்கம்',
      description: `பயனரால் உருவாக்கப்பட்ட சிறப்பு தேர்வு அறை. பாடம்: ${newRoomSubject}`,
      category: 'custom',
      subjectFilter: newRoomSubject === 'All' ? undefined : newRoomSubject,
      durationMinutes: Number(newRoomDuration),
      questionCount: Number(newRoomQCount),
      icon: 'Zap',
      badge: `Code: ${generatedCode}`,
      roomCode: generatedCode,
    };

    onSaveCustomRoom(created);
    setShowCreateModal(false);
    onSelectRoom(created);
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    const found = allRooms.find(r => r.roomCode?.toLowerCase() === joinCodeInput.trim().toLowerCase());
    if (found) {
      onSelectRoom(found);
    } else {
      // Create ad-hoc room with that code
      const adHoc: Room = {
        id: `adhoc-${Date.now()}`,
        title: `Room: ${joinCodeInput.toUpperCase()}`,
        title_tamil: `அறை குறியீடு: ${joinCodeInput.toUpperCase()}`,
        description: 'குறியீடு மூலம் இணைக்கப்பட்ட 100 வினா சிறப்புத் தேர்வு அரங்கம்.',
        category: 'custom',
        durationMinutes: 90,
        questionCount: 100,
        icon: 'Hash',
        badge: joinCodeInput.toUpperCase(),
        roomCode: joinCodeInput.toUpperCase(),
      };
      onSelectRoom(adHoc);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight tamil-font">
            தேர்வு அரங்கங்கள் (Separate Exam Rooms)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            பாட வாரியான பிரத்யேக அரங்கங்கள், முழு மாதிரித் தேர்வுகள் & நண்பர்களுடன் பகிரும் தனிப்பயன் அறைகள்.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl text-sm shadow-md shadow-emerald-600/20 flex items-center gap-2 active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span className="tamil-font">புதிய அரங்கம் அமை</span>
            <span className="hidden sm:inline">(Create Room)</span>
          </button>
        </div>
      </div>

      {/* Join Room by Code Bar */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-4 sm:p-5 text-white shadow-md flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-amber-400">
            <Hash className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm sm:text-base tamil-font">
              அறை குறியீடு மூலம் சேர் (Join Room by Code)
            </h3>
            <p className="text-xs text-slate-300">
              நண்பர் அல்லது ஆசிரியர் வழங்கிய குறியீட்டை (Room Code) உள்ளிட்டு உடனே தேர்வில் இணையுங்கள்.
            </p>
          </div>
        </div>

        <form onSubmit={handleJoinByCode} className="flex items-center gap-2 w-full md:w-auto">
          <input
            type="text"
            placeholder="எ.கா. TNPSC-4029"
            value={joinCodeInput}
            onChange={(e) => setJoinCodeInput(e.target.value)}
            className="bg-white/10 border border-white/20 rounded-xl px-4 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 w-full sm:w-48"
          />
          <button
            type="submit"
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-sm transition-all whitespace-nowrap active:scale-95"
          >
            இணை (Join)
          </button>
        </form>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {[
            { id: 'all', label: 'அனைத்தும்', sub: 'All Rooms' },
            { id: 'tamil', label: 'பொதுத்தமிழ்', sub: 'General Tamil' },
            { id: 'gs', label: 'பொது அறிவு', sub: 'General Studies' },
            { id: 'maths', label: 'கணிதம்', sub: 'Maths & Aptitude' },
            { id: 'mock', label: 'முழு மாதிரித் தேர்வு', sub: 'Full Mock' },
            { id: 'custom', label: 'தனிப்பயன் அறைகள்', sub: 'Custom Rooms' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                activeCategory === cat.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <span className="block tamil-font">{cat.label}</span>
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="அரங்கங்களைத் தேடுக..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800"
          />
        </div>
      </div>

      {/* Rooms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredRooms.map((room) => {
          const iconMap: { [key: string]: any } = {
            BookOpen,
            Landmark,
            Calculator,
            Flame,
            Award,
            Zap,
            Hash,
            FileText,
          };
          const IconComponent = iconMap[room.icon] || BookOpen;

          return (
            <div
              key={room.id}
              className="bg-white rounded-2xl p-6 border border-slate-200 hover:border-emerald-500 shadow-xs hover:shadow-lg hover:shadow-emerald-500/5 transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:scale-105 group-hover:bg-emerald-600 group-hover:text-white transition-all">
                    <IconComponent className="w-6 h-6" />
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200/60 group-hover:bg-emerald-100 group-hover:text-emerald-800 transition-colors">
                    {room.badge}
                  </span>
                </div>

                <h3 className="font-extrabold text-lg text-slate-900 group-hover:text-emerald-700 transition-colors tamil-font leading-snug">
                  {room.title_tamil}
                </h3>
                <p className="text-xs text-slate-400 font-semibold mb-2">{room.title}</p>
                
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  {room.description}
                </p>

                {room.roomCode && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-mono font-bold mb-3">
                    <Hash className="w-3.5 h-3.5 text-amber-600" />
                    <span>Room Code: {room.roomCode}</span>
                  </div>
                )}
              </div>

              <div>
                <div className="grid grid-cols-2 gap-2 py-3 border-y border-slate-100 text-xs text-slate-600 mb-4">
                  <div className="flex items-center gap-1.5 font-medium">
                    <HelpCircle className="w-4 h-4 text-slate-400" />
                    <span>{room.questionCount} வினாக்கள்</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-medium">
                    <Timer className="w-4 h-4 text-slate-400" />
                    <span>{room.durationMinutes} நிமிடங்கள்</span>
                  </div>
                </div>

                <button
                  onClick={() => onSelectRoom(room)}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm active:scale-98 transition-all"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>தேர்வில் நுழைக (Enter Room)</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: Create Custom Room */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <h2 className="text-xl font-extrabold text-slate-900 tamil-font">
              புதிய தனிப்பயன் தேர்வு அரங்கம் அமை (Create Custom Room)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              உங்கள் தேவைக்கேற்ப வினா எண்ணிக்கை மற்றும் நேரத்தை நிர்ணயித்து சொந்த அறையை உருவாக்குங்கள்.
            </p>

            <form onSubmit={handleCreateRoom} className="space-y-4 mt-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  அரங்கத்தின் பெயர் (தமிழ்)
                </label>
                <input
                  type="text"
                  placeholder="எ.கா. வார இறுதி திருப்புதல் தேர்வு"
                  value={newRoomTitleTamil}
                  onChange={(e) => setNewRoomTitleTamil(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Room Title (English)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Weekend Speed Challenge"
                  value={newRoomTitle}
                  onChange={(e) => setNewRoomTitle(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  பாடம் தேர்வு (Subject Filter)
                </label>
                <select
                  value={newRoomSubject}
                  onChange={(e) => setNewRoomSubject(e.target.value as any)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
                >
                  <option value="All">அனைத்து பாடங்களும் (Mixed Full Syllabus)</option>
                  <option value="General Tamil">பொதுத்தமிழ் (General Tamil)</option>
                  <option value="General Studies">பொது அறிவு (General Studies)</option>
                  <option value="Aptitude & Mental Ability">கணிதம் & திறனறிதல் (Maths & Aptitude)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    வினாக்கள் எண்ணிக்கை
                  </label>
                  <select
                    value={newRoomQCount}
                    onChange={(e) => setNewRoomQCount(Number(e.target.value))}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
                  >
                    <option value={100}>100 வினாக்கள் (Full Test)</option>
                    <option value={75}>75 வினாக்கள்</option>
                    <option value={50}>50 வினாக்கள்</option>
                    <option value={30}>30 வினாக்கள்</option>
                    <option value={20}>20 வினாக்கள்</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    தேர்வு நேரம் (நிமிடம்)
                  </label>
                  <select
                    value={newRoomDuration}
                    onChange={(e) => setNewRoomDuration(Number(e.target.value))}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
                  >
                    <option value={60}>60 நிமிடங்கள்</option>
                    <option value={75}>75 நிமிடங்கள்</option>
                    <option value={90}>90 நிமிடங்கள் (Standard)</option>
                    <option value={100}>100 நிமிடங்கள்</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  ரத்து செய் (Cancel)
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md shadow-emerald-600/20 active:scale-95 transition-all"
                >
                  உருவாக்கித் தொடங்கு (Create & Start)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
