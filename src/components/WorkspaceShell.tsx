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
  onGoHome,
  children,
}: {
  activeView: WorkspaceView;
  user: UserProfile;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSelectView: (view: WorkspaceView) => void;
  onNewPublication: () => void;
  onLogout: () => void;
  onGoHome: () => void;
  children: React.ReactNode;
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const navItems: { id: WorkspaceView; label: string; icon: typeof House }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: House },
    { id: 'projects', label: 'Project library', icon: FolderOpen },
    { id: 'templates', label: 'Templates', icon: SquaresFour },
    { id: 'design-system', label: 'Design system', icon: Palette },
    { id: 'settings', label: 'Settings', icon: GearSix },
  ];

  const renderNav = (onAfterClick?: () => void) => (
    <div className="flex flex-col h-full justify-between p-4">
      <div className="space-y-6">
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2.5 title-3 font-semibold text-[var(--text-primary)] px-2 cursor-pointer"
        >
          <LayoutLabMark size={22} />
          LayoutLab
        </button>

        <button
          type="button"
          onClick={() => {
            onNewPublication();
            onAfterClick?.();
          }}
          className="btn-editorial-primary button-sm w-full inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus size={15} weight="bold" />
          New publication
        </button>

        <nav aria-label="Workspace navigation" className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView(item.id);
                  onAfterClick?.();
                }}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-md body-5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--surface-primary-hover)] text-[var(--text-primary)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon size={18} weight={active ? 'fill' : 'regular'} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 pt-4 border-t border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full flex items-center justify-between px-3 py-2 rounded-md body-6 text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <span className="flex items-center gap-2">
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            {theme === 'light' ? 'Darkroom mode' : 'Paper light mode'}
          </span>
        </button>

        <div className="px-3 py-2 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-subtle)]">
          <p className="body-4 text-[var(--text-primary)] truncate">{user.name}</p>
          <p className="caption-5 text-[var(--text-tertiary)] truncate">{user.studioName || user.email}</p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-md body-6 text-[var(--text-secondary)] hover:text-[var(--text-error)] hover:bg-[var(--surface-error-subtle)] transition-colors cursor-pointer"
