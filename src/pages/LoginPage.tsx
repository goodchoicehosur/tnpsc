import React, { useState } from 'react';
import {
  Award,
  Lock,
  User,
  Mail,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  ShieldCheck,
  GraduationCap,
  AlertCircle,
  Loader2,
  BookOpenCheck,
} from 'lucide-react';
import { AuthUser } from '../types';
import { authApi } from '../utils/api';

interface LoginPageProps {
  onAuthSuccess: (user: AuthUser) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onAuthSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await authApi.login(username.trim(), password);
        onAuthSuccess(res.user);
      } else {
        const res = await authApi.register({
          username: username.trim(),
          fullName: fullName.trim(),
          email: email.trim(),
          password,
        });
        onAuthSuccess(res.user);
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (u: string, p: string) => {
    setMode('login');
    setUsername(u);
    setPassword(p);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 flex items-center justify-center p-4">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200/20">
        {/* Left Branding Panel */}
        <div className="lg:col-span-5 bg-gradient-to-br from-emerald-700 via-teal-800 to-slate-900 text-white p-7 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-20 -right-20 w-56 h-56 bg-emerald-400/10 rounded-full blur-3xl" />
          <div className="relative z-10 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center border border-white/20 shadow-lg">
                <Award className="w-7 h-7 text-emerald-200" />
              </div>
              <div>
                <h1 className="text-xl font-black tracking-tight tamil-font">TNPSC வெற்றிப் பாதை</h1>
                <p className="text-xs text-emerald-200 font-medium">Exam Simulator & Learning Hub</p>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <h2 className="text-2xl sm:text-3xl font-black leading-snug tamil-font">
                அரசுப் பணி கனவை நனவாக்கும் முழுமையான பயிற்சி தளம்
              </h2>
              <p className="text-sm text-emerald-100/90 leading-relaxed">
                5,200+ authentic bilingual TNPSC Group 1, 2/2A &amp; Group 4 questions, 100-question timed mock tests, instant score locking, and one-liner revision vault.
              </p>
            </div>

            <div className="space-y-3 pt-2 text-xs text-emerald-100">
              <div className="flex items-center gap-2.5 bg-white/10 rounded-xl p-3 border border-white/10">
                <GraduationCap className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Personal exam history, weak topic alerts &amp; study targets saved per user account.</span>
              </div>
              <div className="flex items-center gap-2.5 bg-white/10 rounded-xl p-3 border border-white/10">
                <BookOpenCheck className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Admin portal to upload Tamil/English PDF question papers &amp; track student results.</span>
              </div>
            </div>
          </div>

          {/* Quick Demo Accounts */}
          <div className="relative z-10 mt-8 bg-slate-950/40 rounded-2xl p-4 border border-white/10 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Quick Demo Credentials (1-Click Fill)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('admin', 'admin123')}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-left text-xs transition-colors"
              >
                <span className="flex items-center gap-2 font-semibold">
                  <ShieldCheck className="w-4 h-4 text-amber-300" />
                  Admin: <code className="text-emerald-200">admin</code> / <code className="text-emerald-200">admin123</code>
                </span>
                <span className="text-[10px] bg-amber-400/20 text-amber-200 px-2 py-0.5 rounded-full font-bold">
                  Fill
                </span>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('student1', 'student123')}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-left text-xs transition-colors"
              >
                <span className="flex items-center gap-2 font-semibold">
                  <User className="w-4 h-4 text-emerald-300" />
                  Student: <code className="text-emerald-200">student1</code> / <code className="text-emerald-200">student123</code>
                </span>
                <span className="text-[10px] bg-emerald-400/20 text-emerald-200 px-2 py-0.5 rounded-full font-bold">
                  Fill
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          {/* Tab Switch */}
          <div className="flex bg-slate-100 p-1 rounded-2xl mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LogIn className="w-4 h-4" />
              <span>உள்நுழைவு (Sign In)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>புதிய கணக்கு (Register)</span>
            </button>
          </div>

          <div className="mb-6">
            <h3 className="text-2xl font-black text-slate-900 tamil-font">
              {mode === 'login' ? 'உங்கள் கணக்கில் உள்நுழையவும்' : 'புதிய மாணவர் கணக்கை உருவாக்கவும்'}
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              {mode === 'login'
                ? 'Sign in with your username and password to access exams and track scores.'
                : 'Register as a student to save your test results, study targets, and progress.'}
            </p>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-3.5 text-sm">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Full Name / முழுப் பெயர் *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Karthik Raja"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Username / பயனர் பெயர் *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={mode === 'login' ? 'admin or student1' : 'letters, numbers, underscore (e.g. karthik_01)'}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Email (Optional)
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Password / கடவுச்சொல் *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? 6 : 1}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'login' ? 'Enter your password' : 'Minimum 6 characters'}
                  className="w-full pl-10 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-700 hover:brightness-105 text-white font-bold rounded-xl text-sm shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : mode === 'login' ? (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>உள்நுழைக (Sign In)</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>கணக்கை உருவாக்கு (Create Account)</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
