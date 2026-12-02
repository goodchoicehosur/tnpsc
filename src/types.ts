export interface Question {
  id: string;
  subject: string;
  subject_tamil: string;
  topic: string;
  topic_tamil: string;
  question: string;
  question_tamil?: string;
  question_english?: string;
  options: string[];
  answer_index: number;
  explanation: string;
  explanation_tamil?: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  upload_id?: string;
}

export type UserRole = 'admin' | 'user';

export interface AuthUser {
  id: number;
  username: string;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  lastLogin: string;
}

export interface AdminUserSummary extends AuthUser {
  stats: {
    attemptCount: number;
    totalQuestionsAnswered: number;
    totalCorrect: number;
    avgAccuracy: number;
    bestAccuracy: number;
    lastExamDate: string;
  };
}

export interface AdminOverview {
  totalUsers: number;
  studentUsers: number;
  totalAttempts: number;
  totalQuestionsAnswered: number;
  totalCorrectAnswers: number;
  overallAccuracy: number;
  uploadedPdfsCount: number;
  uploadedQuestionsCount: number;
  totalBankQuestions: number;
  storageMode?: 'postgres' | 'sqlite-local' | 'sqlite-ephemeral';
}

export interface AdminUploadReport {
  file: string;
  blocks: number;
  added: number;
  duplicates: number;
  rejected: number;
  note?: string;
}

export interface AdminPdfUpload {
  id: string;
  filename: string;
  mode: string;
  defaultTopic: string;
  uploadedBy: number;
  uploadedByName: string;
  filesProcessed: number;
  blocksFound: number;
  addedCount: number;
  duplicateCount: number;
  rejectedCount: number;
  bySubject: Record<string, number>;
  fileReports: AdminUploadReport[];
  roomId: string;
  createdAt: string;
}

export interface AdminExamAttempt extends ExamAttempt {
  user?: {
    id: number;
    username: string;
    fullName: string;
    role: UserRole;
  };
}

export interface OneLiner {
  id: string;
  subject: string;
  subject_tamil: string;
  topic: string;
  statement: string;
  key_term: string;
  notes: string;
  isStarred?: boolean;
}

export interface Room {
  id: string;
  title: string;
  title_tamil: string;
  description: string;
  category: 'tamil' | 'gs' | 'maths' | 'mock' | 'custom';
  subjectFilter?: string;
  topicFilter?: string;
  durationMinutes: number;
  questionCount: number;
  icon: string;
  badge: string;
  roomCode?: string;
  uploadId?: string;
}

export interface TopicBreakdown {
  topic: string;
  topicTamil: string;
  subject: string;
  total: number;
  correct: number;
  accuracy: number;
  needsFocus: boolean;
}

export interface ExamAttempt {
  id: string;
  roomId: string;
  roomTitle: string;
  roomTitleTamil: string;
  date: string;
  totalQuestions: number;
  score: number;
  correctCount: number;
  incorrectCount: number;
  skippedCount: number;
  accuracy: number;
  timeSpentSeconds: number;
  userAnswers: { [questionId: string]: number };
  questions: Question[];
  topicBreakdown: TopicBreakdown[];
}

export interface StudyPlanTarget {
  dailyQuestionTarget: number;
  completedQuestionsToday: number;
  weeklyTestsTarget: number;
  completedTestsThisWeek: number;
  targetExam: 'Group 4' | 'Group 2/2A' | 'Group 1' | 'VAO';
  targetExamDate: string;
  streakDays: number;
  lastActiveDate: string;
  masteredTopics: string[];
  focusTopics: string[];
}
