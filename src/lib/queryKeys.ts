import type { ExamQuery, ResourceQuery } from '../types';

/** Bütün react-query açarları bir yerdə — invalidation zamanı səhv yazılmasın. */
export const queryKeys = {
  trainings: ['trainings'] as const,
  training: (id: string) => ['trainings', id] as const,
  myTrainings: ['trainings', 'mine'] as const,
  lessons: (id: string) => ['trainings', id, 'lessons'] as const,

  resources: (query: ResourceQuery) => ['resources', 'list', query] as const,
  resourcesAll: ['resources'] as const,
  resource: (id: string) => ['resources', id] as const,
  resourceQuiz: (id: string) => ['resources', id, 'quiz'] as const,
  myResources: ['resources', 'mine'] as const,
  purchasedResources: ['resources', 'purchased'] as const,
  author: (id: string) => ['authors', id] as const,

  exams: (query: ExamQuery) => ['exams', 'list', query] as const,
  examsAll: ['exams'] as const,
  exam: (id: string) => ['exams', id] as const,
  myExams: ['exams', 'mine'] as const,
  examResults: (id: string) => ['exams', 'results', id] as const,
  examContent: (id: string) => ['exams', 'content', id] as const,
  purchasedExams: ['exams', 'purchased'] as const,
  examResult: (attemptId: string) => ['exams', 'attempts', attemptId] as const,
  myAttempts: ['exams', 'attempts', 'mine'] as const,

  quizQuestions: (quizId: string) => ['quiz', quizId] as const,

  blog: ['blog'] as const,
  blogPost: (id: string) => ['blog', id] as const,

  cart: ['cart'] as const,
  orders: ['orders', 'mine'] as const,
  myCertificates: ['certificates', 'mine'] as const,
  certificate: (code: string) => ['certificates', 'verify', code] as const,

  ksqTests: ['ksq', 'tests'] as const,
  ksqResults: (params: object) => ['ksq', 'results', params] as const,
  ksqAll: ['ksq'] as const,
  ksqQuota: ['ksq', 'quota'] as const,
  ksqProfile: ['ksq', 'profile'] as const,

  stats: ['stats'] as const,
  notifications: ['notifications', 'list'] as const,
  unreadCount: ['notifications', 'unread'] as const,

  folders: ['folders'] as const,
  myFolders: ['folders', 'mine'] as const,
  folder: (id: string) => ['folders', 'detail', id] as const,
  folderLibrary: (id: string, parent?: string) => ['folders', 'library', id, parent ?? ''] as const,

  verification: ['verification', 'mine'] as const,
  earnings: ['payouts', 'mine'] as const,

  admin: ['admin'] as const,
};
