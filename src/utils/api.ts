import {
  AdminExamAttempt,
  AdminOverview,
  AdminPdfUpload,
  AdminUserSummary,
  AuthUser,
  ExamAttempt,
  Question,
  Room,
  StudyPlanTarget,
  UserRole,
} from '../types';

const TOKEN_KEY = 'tnpsc_auth_token_v1';

export const getStoredToken = (): string | null => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setStoredToken = (token: string | null): void => {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
};

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let data: any = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || `HTTP ${res.status}` };
  }

  if (!res.ok) {
    if (res.status === 413) {
      throw new Error(
        'File exceeds Vercel 4.5 MB request limit. Please upload individual PDFs (< 4 MB each) instead of a large ZIP.'
      );
    }
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const authApi = {
  login: async (username: string, password: string): Promise<{ token: string; user: AuthUser }> => {
    const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    setStoredToken(res.token);
    return res;
  },

  register: async (payload: {
    username: string;
    fullName: string;
    email?: string;
    password: string;
  }): Promise<{ token: string; user: AuthUser }> => {
    const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(res.token);
    return res;
  },

  me: () => apiFetch<{ user: AuthUser }>('/api/auth/me'),

  logout: async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setStoredToken(null);
    }
  },
};

export const userDataApi = {
  getAll: () =>
    apiFetch<{
      history: ExamAttempt[];
      studyTargets: StudyPlanTarget;
      starredIds: string[];
      customRooms: Room[];
    }>('/api/user/data'),

  getExtraQuestions: () =>
    apiFetch<{ questions: Question[]; sharedRooms: Room[] }>('/api/questions/extra'),

  saveAttempt: (attempt: ExamAttempt, studyTargets: StudyPlanTarget) =>
    apiFetch<{ ok: boolean }>('/api/attempts', {
      method: 'POST',
      body: JSON.stringify({ attempt, studyTargets }),
    }),

  clearAttempts: () =>
    apiFetch<{ ok: boolean }>('/api/attempts', {
      method: 'DELETE',
    }),

  saveTargets: (studyTargets: StudyPlanTarget) =>
    apiFetch<{ ok: boolean }>('/api/user/targets', {
      method: 'PUT',
      body: JSON.stringify({ studyTargets }),
    }),

  saveStarred: (starredIds: string[]) =>
    apiFetch<{ ok: boolean }>('/api/user/starred', {
      method: 'PUT',
      body: JSON.stringify({ starredIds }),
    }),

  saveCustomRooms: (customRooms: Room[]) =>
    apiFetch<{ ok: boolean }>('/api/user/custom-rooms', {
      method: 'PUT',
      body: JSON.stringify({ customRooms }),
    }),
};

export const adminApi = {
  getOverview: () => apiFetch<AdminOverview>('/api/admin/overview'),

  getUsers: () => apiFetch<{ users: AdminUserSummary[] }>('/api/admin/users'),

  createUser: (payload: {
    username: string;
    fullName: string;
    email?: string;
    password: string;
    role: UserRole;
  }) =>
    apiFetch<{ user: AuthUser }>('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateUser: (
    userId: number,
    payload: { role?: UserRole; isActive?: boolean; newPassword?: string }
  ) =>
    apiFetch<{ user: AuthUser }>(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getAttempts: (userId?: number) => {
    const query = userId ? `?userId=${userId}` : '';
    return apiFetch<{ attempts: AdminExamAttempt[] }>(`/api/admin/attempts${query}`);
  },

  getUploads: () => apiFetch<{ uploads: AdminPdfUpload[] }>('/api/admin/uploads'),

  uploadPdf: (params: {
    file: File;
    mode: string;
    defaultTopic?: string;
    createRoom: boolean;
    roomTitle?: string;
  }) => {
    const form = new FormData();
    form.append('file', params.file);
    form.append('mode', params.mode);
    form.append('defaultTopic', params.defaultTopic || '');
    form.append('createRoom', params.createRoom ? 'true' : 'false');
    form.append('roomTitle', params.roomTitle || '');
    return apiFetch<{
      upload: AdminPdfUpload;
      room: Room | null;
      previewQuestions: Question[];
    }>('/api/admin/upload-pdf', {
      method: 'POST',
      body: form,
    });
  },

  deleteUpload: (uploadId: string) =>
    apiFetch<{ ok: boolean }>(`/api/admin/uploads/${encodeURIComponent(uploadId)}`, {
      method: 'DELETE',
    }),
};
