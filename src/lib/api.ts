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

