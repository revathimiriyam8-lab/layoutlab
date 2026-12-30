import React, { useState } from 'react';
import {
  BookOpen,
  FolderOpen,
  GearSix,
  House,
  List,
  Moon,
  Palette,
  Plus,
  SignOut,
  SquaresFour,
  Sun,
  X,
} from '@phosphor-icons/react';
import { LayoutLabMark } from './BrandMark';
import {
  PAGE_FORMATS,
  type PageFormatId,
  type PublicationCategory,
  type UserProfile,
} from '../types';

export type WorkspaceView = 'dashboard' | 'projects' | 'templates' | 'design-system' | 'settings';

export function NewPublicationModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    subtitle: string;
    category: PublicationCategory;
    formatId: PageFormatId;
    issueNumber: string;
  }) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<PublicationCategory>('Magazine');
  const [formatId, setFormatId] = useState<PageFormatId>('magazine-a4');
  const [issueNumber, setIssueNumber] = useState('01');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter a title for your publication.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onCreate({
        title: title.trim(),
        subtitle: subtitle.trim(),
        category,
        formatId,
        issueNumber: issueNumber.trim() || '01',
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create publication.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg bg-[var(--surface-secondary)] border border-[var(--border-primary)] rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="heading-6 text-[var(--text-primary)]">New publication</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-[var(--border-error)] bg-[var(--surface-error-subtle)] text-[var(--text-error)] px-3 py-2 body-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="np-title" className="block title-5 text-[var(--text-primary)] mb-1">
              Title
            </label>
            <input
              id="np-title"
              autoFocus
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Autumn Monograph"
              className="input-editorial w-full"
            />
          </div>

          <div>
            <label htmlFor="np-subtitle" className="block title-5 text-[var(--text-primary)] mb-1">
              Subtitle
            </label>
            <input
              id="np-subtitle"
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Essays on print, space, and material craft"
              className="input-editorial w-full"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="np-category" className="block title-5 text-[var(--text-primary)] mb-1">
                Category
              </label>
              <select
                id="np-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as PublicationCategory)}
                className="input-editorial w-full"
              >
                {(['Magazine', 'Newspaper', 'Fashion', 'Portfolio', 'Brochure', 'Report', 'Poster'] as const).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="np-issue" className="block title-5 text-[var(--text-primary)] mb-1">
                Issue number
              </label>
              <input
                id="np-issue"
                type="text"
                value={issueNumber}
                onChange={(e) => setIssueNumber(e.target.value)}
                className="input-editorial w-full font-mono-num"
              />
            </div>
          </div>

          <div>
            <label htmlFor="np-format" className="block title-5 text-[var(--text-primary)] mb-1">
              Page format
            </label>
            <select
              id="np-format"
              value={formatId}
              onChange={(e) => setFormatId(e.target.value as PageFormatId)}
              className="input-editorial w-full"
            >
              {PAGE_FORMATS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label} ({f.widthMm} × {f.heightMm} mm)
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-editorial-secondary button-sm cursor-pointer">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-editorial-primary button-sm cursor-pointer">
              {saving ? 'Creating...' : 'Create publication'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function WorkspaceShell({
  activeView,
  user,
  theme,
  onToggleTheme,
  onSelectView,
  onNewPublication,
  onLogout,
