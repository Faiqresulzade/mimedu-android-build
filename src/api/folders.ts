import { api, type UploadFile } from './client';
import type {
  AdminFolder,
  FolderLibrary,
  FolderMembers,
  SaveFolderRequest,
  TeacherFolder,
  TraceResult,
} from '../types';

export const foldersApi = {
  async list() {
    const { data } = await api.get<TeacherFolder[]>('/folders');
    return data;
  },
  /** Aldığım qovluqlar — müddəti bitənlər də. */
  async mine() {
    const { data } = await api.get<TeacherFolder[]>('/folders/mine');
    return data;
  },
  async get(id: string) {
    const { data } = await api.get<TeacherFolder>(`/folders/${id}`);
    return data;
  },
  /** Drive girişi veriləcək Google hesabı. */
  async setDriveEmail(id: string, email: string) {
    const { data } = await api.put<TeacherFolder>(`/folders/${id}/drive-email`, { email });
    return data;
  },

  /** Qovluğun sənədləri; parent boşdursa kök. */
  async library(id: string, parent?: string) {
    const { data } = await api.get<FolderLibrary>(`/folders/${id}/library`, { params: parent ? { parent } : {} });
    return data;
  },
  /** Müəllimin gizli izi olan nüsxə — `lib/files.downloadProtected` ilə endirilir. */
  downloadPath(id: string, fileId: string, format: string) {
    return `/folders/${id}/library/${encodeURIComponent(fileId)}/download?format=${encodeURIComponent(format)}`;
  },

  /* Aşağıdakılar yalnız Admin. */
  async libraryStatus() {
    const { data } = await api.get<{ configured: boolean; serviceAccountEmail: string | null }>(
      '/admin/folders/library-status',
    );
    return data;
  },
  /** Yayılmış sənəd kimin nüsxəsidir. */
  async trace(file: UploadFile) {
    const form = new FormData();
    form.append('file', file as unknown as Blob);
    const { data } = await api.post<TraceResult>('/admin/folders/trace', form, {
      timeout: 120000,
    });
    return data;
  },
  async traceText(text: string) {
    const { data } = await api.post<TraceResult>('/admin/folders/trace-text', { text });
    return data;
  },
  async all() {
    const { data } = await api.get<AdminFolder[]>('/admin/folders');
    return data;
  },
  async create(payload: SaveFolderRequest) {
    const { data } = await api.post<AdminFolder>('/admin/folders', payload);
    return data;
  },
  async update(id: string, payload: SaveFolderRequest) {
    const { data } = await api.put<AdminFolder>(`/admin/folders/${id}`, payload);
    return data;
  },
  async remove(id: string) {
    await api.delete(`/admin/folders/${id}`);
  },
  /** Poster şəkli (jpg, png, webp; maks. 5 MB). */
  async uploadPoster(id: string, file: UploadFile) {
    const form = new FormData();
    form.append('file', file as unknown as Blob);
    const { data } = await api.post<AdminFolder>(`/admin/folders/${id}/poster`, form);
    return data;
  },
  async removePoster(id: string) {
    const { data } = await api.delete<AdminFolder>(`/admin/folders/${id}/poster`);
    return data;
  },
  async members(id: string) {
    const { data } = await api.get<FolderMembers>(`/admin/folders/${id}/members`);
    return data;
  },
  async grant(id: string, email: string, days: number) {
    const { data } = await api.post<FolderMembers>(`/admin/folders/${id}/members`, { email, days });
    return data;
  },
  async removeMember(id: string, membershipId: string) {
    await api.delete(`/admin/folders/${id}/members/${membershipId}`);
  },
};
