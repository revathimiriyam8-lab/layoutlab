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
