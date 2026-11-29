import React from 'react';
import { 
  Compass, 
  DoorOpen, 
  History, 
  Target, 
  BookOpenCheck, 
  Flame, 
  Award,
  Sparkles
} from 'lucide-react';
import { StudyPlanTarget } from '../types';

interface NavbarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  studyTargets: StudyPlanTarget;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, setCurrentTab, studyTargets }) => {
  const navItems = [
    { id: 'dashboard', label: 'முகப்பு', sub: 'Dashboard', icon: Compass },
    { id: 'rooms', label: 'தேர்வு அரங்கங்கள்', sub: 'Exam Rooms', icon: DoorOpen },
    { id: 'history', label: 'தேர்வு வரலாறு', sub: 'Exam History', icon: History },
    { id: 'studyplan', label: 'படிப்புத் திட்டம்', sub: 'Study Targets', icon: Target },
    { id: 'vault', label: 'கற்றல் அரங்கம்', sub: 'One-Liners Vault', icon: BookOpenCheck },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Branding */}
          <div 
            onClick={() => setCurrentTab('dashboard')} 
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-800 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-emerald-800 to-teal-700 bg-clip-text text-transparent tamil-font">
                  TNPSC வெற்றிப் பாதை
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                  Group 1, 2/2A, 4
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">Exam Simulator & Intelligent Learning Hub</p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentTab(item.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                  <div className="text-left">
                    <span className="block leading-none tamil-font">{item.label}</span>
                    <span className={`block text-[10px] leading-tight opacity-75 ${isActive ? 'text-white' : 'text-slate-400'}`}>
                      {item.sub}
                    </span>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Right Header: Streak & Quick Room CTA */}
          <div className="flex items-center gap-3">
            {/* Streak Badge */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 shadow-xs" title="Daily Study Streak">
              <Flame className="w-4 h-4 text-amber-600 fill-amber-500 animate-pulse" />
              <span className="text-xs font-bold">{studyTargets.streakDays} Day Streak</span>
            </div>

            <button
              onClick={() => setCurrentTab('rooms')}
              className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-600 to-teal-700 text-white px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold shadow-md shadow-emerald-600/20 hover:brightness-105 active:scale-95 transition-all"
            >
              <Sparkles className="w-4 h-4 text-emerald-200" />
              <span className="hidden sm:inline">அரங்கில் சேர்</span>
              <span>Enter Room</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation bar */}
        <div className="flex md:hidden overflow-x-auto py-2 gap-1 border-t border-slate-100 scrollbar-none">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap font-medium transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white font-semibold'
                    : 'text-slate-600 bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
