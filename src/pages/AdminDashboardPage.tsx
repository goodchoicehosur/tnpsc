import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Users,
  FileUp,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  Eye,
  Search,
  UserPlus,
  KeyRound,
  RefreshCw,
  BarChart3,
  Award,
  Layers,
  X,
  Check,
  Ban,
  Sparkles,
} from 'lucide-react';
import {
  AdminExamAttempt,
  AdminOverview,
  AdminPdfUpload,
  AdminUserSummary,
  AuthUser,
  Question,
  UserRole,
} from '../types';
import { adminApi } from '../utils/api';

interface AdminDashboardPageProps {
  currentUser: AuthUser;
  onInspectAttempt: (attempt: AdminExamAttempt) => void;
  onQuestionsUpdated: () => Promise<void>;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  currentUser,
  onInspectAttempt,
  onQuestionsUpdated,
}) => {
  const [subTab, setSubTab] = useState<'tests' | 'upload' | 'users'>('tests');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [attempts, setAttempts] = useState<AdminExamAttempt[]>([]);
  const [uploads, setUploads] = useState<AdminPdfUpload[]>([]);

  // Filters for Test Data view
  const [selectedUserId, setSelectedUserId] = useState<string>('all');
  const [attemptSearch, setAttemptSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');

  // PDF Upload state (supports selecting multiple PDFs or a ZIP)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadMode, setUploadMode] = useState<string>('auto');
  const [defaultTopic, setDefaultTopic] = useState<string>('');
  const [createRoom, setCreateRoom] = useState<boolean>(true);
  const [roomTitle, setRoomTitle] = useState<string>('');
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [uploadResult, setUploadResult] = useState<{
    upload: AdminPdfUpload;
    previewQuestions: Question[];
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deletingUploadId, setDeletingUploadId] = useState<string | null>(null);

  // Create User modal state
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('user');
  const [creatingUser, setCreatingUser] = useState(false);

  // Reset Password modal state
  const [resetTargetUser, setResetTargetUser] = useState<AdminUserSummary | null>(null);
  const [resetPasswordInput, setResetPasswordInput] = useState('');
  const [savingUserAction, setSavingUserAction] = useState(false);

  const loadAdminData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, us, atts, ups] = await Promise.all([
        adminApi.getOverview(),
        adminApi.getUsers(),
        adminApi.getAttempts(),
        adminApi.getUploads(),
      ]);
      setOverview(ov);
      setUsers(us.users);
      setAttempts(atts.attempts);
      setUploads(ups.uploads);
    } catch (err: any) {
      setError(err?.message || 'Failed to load admin dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFiles.length === 0) {
      setUploadError('Please choose one or more .pdf files (or a .zip archive) first.');
      return;
    }
    setUploadError(null);
    setUploadResult(null);
    setUploading(true);
    try {
      let totalAdded = 0;
      let totalDup = 0;
      let totalRej = 0;
      let totalBlocks = 0;
      let lastUpload: AdminPdfUpload | null = null;
      const collectedPreviews: Question[] = [];

      for (let idx = 0; idx < selectedFiles.length; idx++) {
        const file = selectedFiles[idx];
        setUploadProgress(`Uploading ${idx + 1}/${selectedFiles.length}: ${file.name}`);
        const res = await adminApi.uploadPdf({
          file,
          mode: uploadMode,
          defaultTopic,
          createRoom,
          roomTitle: selectedFiles.length === 1 ? roomTitle.trim() : '',
        });
        totalAdded += res.upload.addedCount;
        totalDup += res.upload.duplicateCount;
        totalRej += res.upload.rejectedCount;
        totalBlocks += res.upload.blocksFound;
        lastUpload = res.upload;
        if (collectedPreviews.length < 8) {
          collectedPreviews.push(...res.previewQuestions.slice(0, 8 - collectedPreviews.length));
        }
      }

      if (lastUpload) {
        setUploadResult({
          upload:
            selectedFiles.length > 1
              ? {
                  ...lastUpload,
                  filename: `${selectedFiles.length} files uploaded`,
                  addedCount: totalAdded,
                  duplicateCount: totalDup,
                  rejectedCount: totalRej,
                  blocksFound: totalBlocks,
                }
              : lastUpload,
          previewQuestions: collectedPreviews,
        });
      }
      setSelectedFiles([]);
      setRoomTitle('');
      await Promise.all([loadAdminData(), onQuestionsUpdated()]);
    } catch (err: any) {
      setUploadError(err?.message || 'PDF upload and extraction failed.');
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  const handleDeleteUpload = async (uploadId: string) => {
    setDeletingUploadId(uploadId);
    try {
      await adminApi.deleteUpload(uploadId);
      await Promise.all([loadAdminData(), onQuestionsUpdated()]);
    } catch (err: any) {
      setError(err?.message || 'Failed to delete upload batch.');
    } finally {
      setDeletingUploadId(null);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    setError(null);
    try {
      await adminApi.createUser({
        username: newUsername.trim(),
        fullName: newFullName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        role: newRole,
      });
      setShowCreateUserModal(false);
      setNewUsername('');
      setNewFullName('');
      setNewEmail('');
      setNewPassword('');
      setNewRole('user');
      await loadAdminData();
    } catch (err: any) {
      setError(err?.message || 'Failed to create user.');
    } finally {
      setCreatingUser(false);
    }
  };

  const handleToggleRole = async (u: AdminUserSummary) => {
    setSavingUserAction(true);
    try {
      await adminApi.updateUser(u.id, { role: u.role === 'admin' ? 'user' : 'admin' });
      await loadAdminData();
    } catch (err: any) {
      setError(err?.message || 'Failed to update role.');
    } finally {
      setSavingUserAction(false);
    }
  };

  const handleToggleActive = async (u: AdminUserSummary) => {
    setSavingUserAction(true);
    try {
      await adminApi.updateUser(u.id, { isActive: !u.isActive });
      await loadAdminData();
    } catch (err: any) {
      setError(err?.message || 'Failed to update status.');
    } finally {
      setSavingUserAction(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTargetUser) return;
    setSavingUserAction(true);
    try {
      await adminApi.updateUser(resetTargetUser.id, { newPassword: resetPasswordInput });
      setResetTargetUser(null);
      setResetPasswordInput('');
    } catch (err: any) {
      setError(err?.message || 'Failed to reset password.');
    } finally {
      setSavingUserAction(false);
    }
  };

  const filteredAttempts = attempts.filter((a) => {
    if (selectedUserId !== 'all' && String(a.user?.id) !== selectedUserId) {
      return false;
    }
    if (attemptSearch.trim()) {
      const q = attemptSearch.toLowerCase();
      const hit =
        a.roomTitle.toLowerCase().includes(q) ||
        a.roomTitleTamil.toLowerCase().includes(q) ||
        (a.user?.fullName || '').toLowerCase().includes(q) ||
        (a.user?.username || '').toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  const filteredUsers = users.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      u.username.toLowerCase().includes(q) ||
      u.fullName.toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q)
    );
  });

  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}m ${rem}s`;
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
            <span>Admin Console • Signed in as {currentUser.fullName}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight tamil-font">
            நிர்வாக முகப்பு (Admin Dashboard &amp; PDF Uploader)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Upload Tamil/English PDF question papers &amp; monitor all students&apos; test scores and answer sheets.
          </p>
        </div>

        <button
          onClick={loadAdminData}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold shadow-xs self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {overview?.storageMode === 'sqlite-ephemeral' && (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-2xl text-xs sm:text-sm">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Temporary Vercel Storage Active:</span> Connect a Postgres database (Neon, Supabase, or Vercel Postgres setting <code className="font-mono bg-amber-100 px-1 rounded">POSTGRES_URL</code> or <code className="font-mono bg-amber-100 px-1 rounded">DATABASE_URL</code>) in your Vercel Project Environment Variables so user accounts, test scores, and uploaded PDFs persist permanently.
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between gap-3 bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-2xl text-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Registered Users</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 mt-1">{overview?.totalUsers ?? '—'}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">{overview?.studentUsers ?? 0} students active</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Tests Submitted</span>
            <BarChart3 className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 mt-1">{overview?.totalAttempts ?? '—'}</p>
          <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">
            Avg Accuracy: {overview?.overallAccuracy ?? 0}%
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Questions Practiced</span>
            <Award className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 mt-1">
            {overview?.totalQuestionsAnswered?.toLocaleString() ?? '—'}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {overview?.totalCorrectAnswers?.toLocaleString() ?? 0} correct answers
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Live Question Bank</span>
            <Layers className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 mt-1">
            {overview?.totalBankQuestions?.toLocaleString() ?? '—'}
          </p>
          <p className="text-[11px] text-indigo-600 font-semibold mt-0.5">
            {overview?.uploadedPdfsCount ?? 0} PDFs ({overview?.uploadedQuestionsCount ?? 0} Qs added)
          </p>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 bg-slate-100 p-1.5 rounded-2xl w-fit">
        <button
          onClick={() => setSubTab('tests')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            subTab === 'tests' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <BarChart3 className="w-4 h-4 text-emerald-600" />
          <span>Other User Test Data ({attempts.length})</span>
        </button>

        <button
          onClick={() => setSubTab('upload')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            subTab === 'upload' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileUp className="w-4 h-4 text-indigo-600" />
          <span>Upload PDF / ZIP ({uploads.length})</span>
        </button>

        <button
          onClick={() => setSubTab('users')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            subTab === 'users' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4 text-amber-600" />
          <span>Manage Users ({users.length})</span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: OTHER USER TEST DATA */}
      {/* ===================================================================== */}
      {subTab === 'tests' && (
        <div className="space-y-6">
          {/* Student Leaderboard Cards */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-slate-900 text-base tamil-font">
                  பயனர் வாரியான செயல்திறன் (User Performance Summary)
                </h2>
                <p className="text-xs text-slate-500">Click any user to filter their exam history below.</p>
              </div>
              {selectedUserId !== 'all' && (
                <button
                  onClick={() => setSelectedUserId('all')}
                  className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg hover:bg-emerald-100 self-start"
                >
                  Show All Users
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="px-5 py-3 font-bold">User</th>
                    <th className="px-4 py-3 font-bold">Role</th>
                    <th className="px-4 py-3 font-bold text-center">Tests</th>
                    <th className="px-4 py-3 font-bold text-center">Questions</th>
                    <th className="px-4 py-3 font-bold text-center">Avg Accuracy</th>
                    <th className="px-4 py-3 font-bold text-center">Best Score</th>
                    <th className="px-5 py-3 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => {
                    const isSelected = selectedUserId === String(u.id);
                    return (
                      <tr
                        key={u.id}
                        className={`hover:bg-slate-50 transition-colors ${isSelected ? 'bg-emerald-50/70' : ''}`}
                      >
                        <td className="px-5 py-3.5">
                          <div className="font-bold text-slate-900">{u.fullName}</div>
                          <div className="text-xs text-slate-500">@{u.username}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              u.role === 'admin'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {u.role.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-center font-bold text-slate-800">
                          {u.stats.attemptCount}
                        </td>
                        <td className="px-4 py-3.5 text-center text-slate-600">
                          {u.stats.totalQuestionsAnswered}
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <span
                            className={`font-bold ${
                              u.stats.avgAccuracy >= 70
                                ? 'text-emerald-600'
                                : u.stats.avgAccuracy >= 50
                                ? 'text-amber-600'
                                : 'text-slate-600'
                            }`}
                          >
                            {u.stats.avgAccuracy}%
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-center font-bold text-teal-700">
                          {u.stats.bestAccuracy}%
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            onClick={() => setSelectedUserId(isSelected ? 'all' : String(u.id))}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                              isSelected
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {isSelected ? 'Filtered ✓' : 'View Tests'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* All Attempts List */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-slate-900 text-base tamil-font">
                  அனைத்து பயனர்களின் தேர்வு விடைத்தாள்கள் (All Users&apos; Exam Attempts)
                </h2>
                <p className="text-xs text-slate-500">
                  Showing {filteredAttempts.length} attempt(s). Click &quot;Inspect Result&quot; to open the full score &amp; answer review.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="all">All Users ({users.length})</option>
                  {users.map((u) => (
                    <option key={u.id} value={String(u.id)}>
                      {u.fullName} (@{u.username}) - {u.stats.attemptCount} tests
                    </option>
                  ))}
                </select>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search user or exam..."
                    value={attemptSearch}
                    onChange={(e) => setAttemptSearch(e.target.value)}
                    className="pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </div>

            {filteredAttempts.length === 0 ? (
              <div className="p-10 text-center text-slate-500 text-sm">
                No exam attempts recorded yet for the selected filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                    <tr>
                      <th className="px-5 py-3 font-bold">Student</th>
                      <th className="px-4 py-3 font-bold">Exam Room</th>
                      <th className="px-4 py-3 font-bold">Date</th>
                      <th className="px-4 py-3 font-bold text-center">Score</th>
                      <th className="px-4 py-3 font-bold text-center">Accuracy</th>
                      <th className="px-4 py-3 font-bold text-center">Time</th>
                      <th className="px-5 py-3 font-bold text-right">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAttempts.map((att) => (
                      <tr key={att.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3.5">
                          <div className="font-bold text-slate-900">
                            {att.user?.fullName || 'Unknown'}
                          </div>
                          <div className="text-xs text-slate-500">@{att.user?.username || 'user'}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-slate-800 tamil-font">{att.roomTitleTamil}</div>
                          <div className="text-xs text-slate-500">{att.roomTitle}</div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                          {new Date(att.date).toLocaleString()}
                        </td>
                        <td className="px-4 py-3.5 text-center font-bold text-slate-900">
                          {att.correctCount} / {att.totalQuestions}
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              att.accuracy >= 70
                                ? 'bg-emerald-100 text-emerald-800'
                                : att.accuracy >= 50
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {att.accuracy}%
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-center text-xs text-slate-500">
                          {formatDuration(att.timeSpentSeconds)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            onClick={() => onInspectAttempt(att)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Inspect Result</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: PDF / ZIP UPLOADER */}
      {/* ===================================================================== */}
      {subTab === 'upload' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-7">
            <div className="flex items-start gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                <FileUp className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 tamil-font">
                  புதிய PDF / ZIP வினாத்தாள் பதிவேற்றம் (Admin Question Paper Importer)
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Supports Arutperunjothi/TAF Bamini &amp; PUA Tamil PDFs, Unicode Tamil PDFs, English GS/Maths PDFs, or a .zip archive containing multiple PDFs with Answer Keys.
                </p>
              </div>
            </div>

            {uploadError && (
              <div className="mb-4 flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3 text-sm">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{uploadError}</span>
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-5">
              {/* File Dropzone */}
              <label className="block border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50/70 hover:bg-emerald-50/30 rounded-2xl p-6 text-center cursor-pointer transition-all">
                <input
                  type="file"
                  accept=".pdf,.zip"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    setSelectedFiles(files);
                    setUploadError(null);
                    if (files.length === 1 && !roomTitle) {
                      setRoomTitle(files[0].name.replace(/\.(pdf|zip)$/i, '').replace(/[_-]+/g, ' ').trim());
                    }
                  }}
                />
                <FileText className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
                {selectedFiles.length > 0 ? (
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {selectedFiles.length === 1
                        ? selectedFiles[0].name
                        : `${selectedFiles.length} files selected (${selectedFiles.map((f) => f.name).slice(0, 3).join(', ')}${selectedFiles.length > 3 ? '...' : ''})`}
                    </p>
                    <p className="text-xs text-emerald-700 font-semibold mt-1">
                      {(
                        selectedFiles.reduce((acc, f) => acc + f.size, 0) /
                        (1024 * 1024)
                      ).toFixed(2)}{' '}
                      MB total • Click to change selection
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-bold text-slate-700">
                      Click to select one or more <span className="text-emerald-700">.pdf</span> files or a{' '}
                      <span className="text-indigo-700">.zip</span> archive
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Automatically decodes Bamini Tamil fonts, cleans formatting, matches Answer Keys, and skips duplicates.
                    </p>
                  </div>
                )}
              </label>

              {/* Options Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Paper Type / Section Rule
                  </label>
                  <select
                    value={uploadMode}
                    onChange={(e) => setUploadMode(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="auto">Auto-detect (Recommended for TAF / TNPSC PDFs)</option>
                    <option value="full_200">Full 200Q Mock (1–100 Tamil, 101–175 GS, 176–200 Maths)</option>
                    <option value="tamil">General Tamil Only (பொதுத்தமிழ்)</option>
                    <option value="gs">General Studies Only (பொது அறிவு)</option>
                    <option value="maths">Aptitude &amp; Mental Ability Only (கணிதம்)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Default Topic (Optional — leave blank to auto-classify)
                  </label>
                  <select
                    value={defaultTopic}
                    onChange={(e) => setDefaultTopic(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">Auto-detect per question</option>
                    <option value="Unit 8: Tamil Society & Heritage">Unit 8: Tamil Society &amp; Heritage</option>
                    <option value="Unit 9: Development Administration">Unit 9: Development Administration</option>
                    <option value="Indian Polity">Indian Polity</option>
                    <option value="History & Culture">History &amp; Culture</option>
                    <option value="Geography">Geography</option>
                    <option value="Indian Economy">Indian Economy</option>
                    <option value="General Science">General Science</option>
                    <option value="Current Affairs">Current Affairs</option>
                    <option value="இலக்கணம்">இலக்கணம் (Tamil Grammar)</option>
                    <option value="இலக்கியம்">இலக்கியம் (Tamil Literature)</option>
                    <option value="திருக்குறள்">திருக்குறள்</option>
                  </select>
                </div>
              </div>

              {/* Create Dedicated Room Option */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createRoom}
                    onChange={(e) => setCreateRoom(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="text-sm font-bold text-slate-800">
                    Also publish a dedicated Exam Room for all users from this PDF
                  </span>
                </label>

                {createRoom && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Exam Room Title
                    </label>
                    <input
                      type="text"
                      value={roomTitle}
                      onChange={(e) => setRoomTitle(e.target.value)}
                      placeholder="e.g. TNPSC Group 4 Special Test - December"
                      className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={uploading || selectedFiles.length === 0}
                className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-700 hover:brightness-105 text-white font-bold rounded-xl text-sm shadow-md shadow-emerald-600/20 flex items-center gap-2 disabled:opacity-50"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{uploadProgress || 'Parsing PDF & Decoding Tamil Questions...'}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Extract &amp; Import Questions Now</span>
                  </>
                )}
              </button>
            </form>

            {/* Upload Extraction Report */}
            {uploadResult && (
              <div className="mt-6 bg-emerald-50 border border-emerald-200 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 text-emerald-900 font-extrabold">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>Import Complete: {uploadResult.upload.filename}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs font-bold">
                    <span className="bg-white px-2.5 py-1 rounded-lg text-emerald-800 border border-emerald-200">
                      +{uploadResult.upload.addedCount} Added
                    </span>
                    <span className="bg-white px-2.5 py-1 rounded-lg text-slate-700 border border-slate-200">
                      {uploadResult.upload.duplicateCount} Duplicates Skipped
                    </span>
                    <span className="bg-white px-2.5 py-1 rounded-lg text-amber-800 border border-amber-200">
                      {uploadResult.upload.rejectedCount} Rejected / No Key
                    </span>
                  </div>
                </div>

                {uploadResult.previewQuestions.length > 0 && (
                  <div className="space-y-2.5 pt-2">
                    <p className="text-xs font-bold text-emerald-900 uppercase tracking-wide">
                      Sample Extracted Questions ({uploadResult.previewQuestions.length} shown)
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {uploadResult.previewQuestions.map((pq) => (
                        <div key={pq.id} className="bg-white rounded-xl p-3.5 border border-emerald-100 text-xs space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] font-bold text-emerald-700">
                            <span>{pq.subject} • {pq.topic}</span>
                          </div>
                          <p className="font-bold text-slate-900 tamil-font line-clamp-3">
                            {pq.question_tamil || pq.question}
                          </p>
                          {pq.question_english && pq.question_tamil && (
                            <p className="text-slate-500 line-clamp-2">{pq.question_english}</p>
                          )}
                          <div className="text-[11px] text-emerald-800 font-semibold pt-1">
                            ✓ Answer: {pq.options[pq.answer_index]}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Upload History Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Uploaded PDF / ZIP History</h3>
            </div>
            {uploads.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No admin PDF uploads yet. Upload a PDF or ZIP above to expand the live question bank.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                    <tr>
                      <th className="px-5 py-3 font-bold">File Name</th>
                      <th className="px-4 py-3 font-bold">Uploaded By</th>
                      <th className="px-4 py-3 font-bold text-center">Added</th>
                      <th className="px-4 py-3 font-bold text-center">Duplicates</th>
                      <th className="px-4 py-3 font-bold text-center">Skipped</th>
                      <th className="px-4 py-3 font-bold">Date</th>
                      <th className="px-5 py-3 font-bold text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {uploads.map((up) => (
                      <tr key={up.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3.5">
                          <div className="font-bold text-slate-900">{up.filename}</div>
                          <div className="text-xs text-slate-500">
                            {up.filesProcessed} PDF(s) • Mode: {up.mode}
                            {up.roomId && ' • Room Created'}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-700">{up.uploadedByName}</td>
                        <td className="px-4 py-3.5 text-center font-bold text-emerald-700">+{up.addedCount}</td>
                        <td className="px-4 py-3.5 text-center text-slate-500">{up.duplicateCount}</td>
                        <td className="px-4 py-3.5 text-center text-amber-700">{up.rejectedCount}</td>
                        <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                          {new Date(up.createdAt).toLocaleString()}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            onClick={() => handleDeleteUpload(up.id)}
                            disabled={deletingUploadId === up.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"
                          >
                            {deletingUploadId === up.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                            <span>Delete</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: USER MANAGEMENT */}
      {/* ===================================================================== */}
      {subTab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900 text-base">Manage Users &amp; Admins</h2>
              <p className="text-xs text-slate-500">Create student/admin accounts, change roles, reset passwords, or deactivate access.</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search user..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <button
                onClick={() => setShowCreateUserModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add User / Admin</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-5 py-3 font-bold">User</th>
                  <th className="px-4 py-3 font-bold">Role</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold">Last Login</th>
                  <th className="px-5 py-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => {
                  const isSelf = u.id === currentUser.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900">
                          {u.fullName} {isSelf && <span className="text-xs text-emerald-600">(You)</span>}
                        </div>
                        <div className="text-xs text-slate-500">
                          @{u.username} {u.email ? `• ${u.email}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            u.role === 'admin' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {u.role.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${
                            u.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {u.isActive ? <Check className="w-3 h-3" /> : <Ban className="w-3 h-3" />}
                          <span>{u.isActive ? 'Active' : 'Disabled'}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {u.lastLogin ? new Date(u.lastLogin).toLocaleString() : 'Never'}
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => {
                            setResetTargetUser(u);
                            setResetPasswordInput('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                        >
                          <KeyRound className="w-3 h-3" />
                          <span>Reset PW</span>
                        </button>
                        {!isSelf && (
                          <>
                            <button
                              disabled={savingUserAction}
                              onClick={() => handleToggleRole(u)}
                              className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold"
                            >
                              {u.role === 'admin' ? 'Make Student' : 'Make Admin'}
                            </button>
                            <button
                              disabled={savingUserAction}
                              onClick={() => handleToggleActive(u)}
                              className={`inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                                u.isActive
                                  ? 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              {u.isActive ? 'Disable' : 'Enable'}
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create User Modal */}
      {showCreateUserModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">Create New Account</h3>
              <button onClick={() => setShowCreateUserModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Full Name"
                value={newFullName}
                onChange={(e) => setNewFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
              />
              <input
                type="text"
                required
                placeholder="Username (a-z, 0-9, _)"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
              />
              <input
                type="email"
                placeholder="Email (optional)"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Password (min 6 chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
              />
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
              >
                <option value="user">Student (Regular User)</option>
                <option value="admin">Admin</option>
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateUserModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingUser}
                  className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl"
                >
                  {creatingUser ? 'Creating...' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTargetUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                Reset Password: @{resetTargetUser.username}
              </h3>
              <button onClick={() => setResetTargetUser(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleResetPasswordSubmit} className="space-y-3">
              <input
                type="password"
                required
                minLength={6}
                placeholder="New password (min 6 chars)"
                value={resetPasswordInput}
                onChange={(e) => setResetPasswordInput(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTargetUser(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingUserAction}
                  className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl"
                >
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
