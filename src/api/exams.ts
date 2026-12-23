import { api, type UploadFile } from './client';
import type {
  CreateExamRequest,
  Exam,
  ExamAnswer,
  ExamAttemptSummary,
  ExamClass,
  ExamContent,
  ExamDetail,
  ExamImageUploadResult,
  ExamImport,
  ExamQuery,
  ExamResult,
  ExamResults,
  ExamRun,
  PagedResult,
  SaveExamClassRequest,
  SaveExamSectionsRequest,
  UpdateExamRequest,
} from '../types';

export const examsApi = {
  async list(query: ExamQuery = {}) {
    const { data } = await api.get<PagedResult<Exam>>('/exams', { params: query });
    return data;
  },

  /** Sualların özü burada YOXDUR — onlar yalnız `start()` ilə açılır. */
  async get(id: string) {
    const { data } = await api.get<ExamDetail>(`/exams/${id}`);
    return data;
  },

  async create(payload: CreateExamRequest) {
    const { data } = await api.post<ExamDetail>('/exams', payload);
    return data;
  },

  /** Yalnız meta məlumatlar — suallara toxunmur. */
  async update(id: string, payload: UpdateExamRequest) {
    const { data } = await api.put<ExamDetail>(`/exams/${id}`, payload);
    return data;
  },

  /** Bütün bölmə/sualları əvəz edir. Cəhd varsa 409. */
  async saveSections(id: string, payload: SaveExamSectionsRequest) {
    const { data } = await api.put<ExamDetail>(`/exams/${id}/sections`, payload);
    return data;
  },

  /** `force` — sinif nəticələri ilə birlikdə. Hesabla işləyən varsa yenə 409. */
  async remove(id: string, force = false) {
    await api.delete(`/exams/${id}`, { params: force ? { force: true } : undefined });
  },

  /** Suallar düzgün cavablarla (müəllif və admin). */
  async content(id: string) {
    const { data } = await api.get<ExamContent>(`/exams/${id}/content`);
    return data;
  },

  /** Hazır testi AI ilə oxuyur (səhifə şəkilləri və ya Word mətni). Aylıq limitlidir. */
  async aiImport(images: UploadFile[], text?: string) {
    const form = new FormData();
    images.forEach((image, i) => form.append('images', { ...image, name: `sehife-${i + 1}.jpg` } as unknown as Blob));
    if (text) form.append('text', text);
    const { data } = await api.post<ExamImport>('/exams/ai/import', form, { timeout: 200_000 });
    return data;
  },

  async results(id: string) {
    const { data } = await api.get<ExamResults>(`/exams/${id}/results`);
    return data;
  },

  async createClass(examId: string, payload: SaveExamClassRequest) {
    const { data } = await api.post<ExamClass>(`/exams/${examId}/classes`, payload);
    return data;
  },

  async updateClass(classId: string, payload: SaveExamClassRequest) {
    const { data } = await api.put<ExamClass>(`/exams/classes/${classId}`, payload);
    return data;
  },

  /** Sinfin nəticələri də silinir. */
  async removeClass(classId: string) {
    await api.delete(`/exams/classes/${classId}`);
  },

  async classAttempt(attemptId: string) {
    const { data } = await api.get<ExamResult>(`/exams/class-attempts/${attemptId}`);
    return data;
  },

  async removeClassAttempt(attemptId: string) {
    await api.delete(`/exams/class-attempts/${attemptId}`);
  },

  /** Sual şəkli — max 5 MB, jpg/png/webp. Sınaq hələ yaradılmasa da olar. */
  async uploadImage(file: UploadFile) {
    const form = new FormData();
    form.append('file', file as unknown as Blob);
    const { data } = await api.post<ExamImageUploadResult>('/exams/images', form);
    return data;
  },

  async mine() {
    const { data } = await api.get<Exam[]>('/exams/mine');
    return data;
  },

  async purchased() {
    const { data } = await api.get<Exam[]>('/exams/purchased');
    return data;
  },

  /**
   * Cəhdi başladır və sualları qaytarır. Təkrar çağırmaq təhlükəsizdir —
   * eyni cəhd qayıdır, vaxt sıfırlanmır.
   */
  async start(id: string) {
    const { data } = await api.post<ExamRun>(`/exams/${id}/start`);
    return data;
  },

  async submit(attemptId: string, answers: ExamAnswer[]) {
    const { data } = await api.post<ExamResult>(`/exams/attempts/${attemptId}/submit`, {
      answers,
    });
    return data;
  },

  async result(attemptId: string) {
    const { data } = await api.get<ExamResult>(`/exams/attempts/${attemptId}`);
    return data;
  },

  async attemptsMine() {
    const { data } = await api.get<ExamAttemptSummary[]>('/exams/attempts/mine');
    return data;
  },
};

