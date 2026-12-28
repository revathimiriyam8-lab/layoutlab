import type {
  ActivityItem,
  DesignSystem,
  EditorialAsset,
  EditorialElement,
  EditorialPage,
  Publication,
  PublicationBundle,
  PublicationCategory,
  PublicationTemplate,
  PageFormatId,
  UserPreferences,
  UserProfile,
} from '../types';

export interface EnrichedPublication extends Publication {
  pageCount: number;
  elementCount: number;
  coverPage: EditorialPage | null;
  coverElements: EditorialElement[];
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('X-Requested-With', 'LayoutLab');
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`/api${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const msg = (data && typeof data.error === 'string')
      ? data.error
      : 'Something went wrong. Please try again.';
    throw new ApiError(msg, res.status);
  }
  return data as T;
}

export const api = {
  // Auth
  me: () => request<{ user: UserProfile | null; preferences: UserPreferences | null }>('/auth/me'),
  register: (payload: { name: string; email: string; password: string; studioName?: string; role?: string }) =>
    request<{ user: UserProfile; preferences: UserPreferences }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ user: UserProfile; preferences: UserPreferences }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  guest: () =>
    request<{ user: UserProfile; preferences: UserPreferences }>('/auth/guest', {
      method: 'POST',
    }),
  logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST' }),

  // Profile & Prefs
  updateProfile: (payload: { name: string; studioName: string; role: string }) =>
    request<{ user: UserProfile }>('/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    request<{ ok: boolean }>('/profile/password', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  updatePreferences: (payload: Partial<UserPreferences>) =>
    request<{ preferences: UserPreferences }>('/preferences', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Activity
  getActivity: () => request<{ activity: ActivityItem[] }>('/activity'),
  logExport: (format: 'PDF' | 'PNG' | 'SVG' | 'JSON', publicationTitle: string, publicationId?: string) =>
    request<{ ok: boolean }>('/activity/export', {
      method: 'POST',
      body: JSON.stringify({ format, publicationTitle, publicationId }),
    }),

  // Templates
  getTemplates: () => request<{ templates: PublicationTemplate[] }>('/templates'),

  // Publications
  listPublications: () => request<{ publications: EnrichedPublication[] }>('/publications'),
  createPublication: (payload: {
    title: string;
    subtitle?: string;
    category?: PublicationCategory;
    formatId?: PageFormatId;
    issueNumber?: string;
    description?: string;
    templateId?: string;
  }) =>
    request<{ publication: Publication; pages: EditorialPage[]; elements: EditorialElement[] }>('/publications', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getPublication: (id: string) =>
    request<{ publication: Publication; pages: EditorialPage[]; elements: EditorialElement[] }>(`/publications/${encodeURIComponent(id)}`),
  savePublication: (
    id: string,
    payload: {
      publication?: Partial<Publication>;
      pages?: EditorialPage[];
      elements?: EditorialElement[];
    }
  ) =>
    request<{ publication: Publication; savedAt: string }>(`/publications/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  duplicatePublication: (id: string) =>
    request<{ publication: Publication; pageCount: number }>(`/publications/${encodeURIComponent(id)}/duplicate`, {
      method: 'POST',
    }),
  deletePublication: (id: string) =>
    request<{ ok: boolean }>(`/publications/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  exportPublicationJson: (id: string) =>
    request<PublicationBundle>(`/publications/${encodeURIComponent(id)}/export-json`),
  importPublicationJson: (bundle: unknown) =>
    request<{ publication: Publication; pages: EditorialPage[]; elements: EditorialElement[] }>('/publications/import-json', {
      method: 'POST',
      body: JSON.stringify(bundle),
    }),

  // Assets
  listAssets: () => request<{ assets: EditorialAsset[] }>('/assets'),
  uploadAsset: (file: File, name?: string) => {
    const form = new FormData();
    form.append('file', file);
    if (name) form.append('name', name);
    return request<{ asset: EditorialAsset }>('/assets/upload', {
      method: 'POST',
      body: form,
    });
  },
  deleteAsset: (id: string) =>
    request<{ ok: boolean }>(`/assets/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Design Systems
  listDesignSystems: () => request<{ designSystems: DesignSystem[] }>('/design-systems'),
  updateDesignSystem: (id: string, payload: Partial<DesignSystem>) =>
    request<{ designSystem: DesignSystem }>(`/design-systems/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  createDesignSystem: (name: string) =>
    request<{ designSystem: DesignSystem }>('/design-systems', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),

  // Backup
  downloadWorkspaceBackup: () => request<Record<string, unknown>>('/backup/workspace'),
};

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min}m ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function slugifyFilename(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'publication';
}

export function makeClientId(prefix: string): string {
  const rand = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().slice(0, 12)
    : Math.random().toString(36).slice(2, 14);
  return `${prefix}-${rand}`;
}
