import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  DownloadSimple,
  MagnifyingGlass,
  Plus,
  Rows,
  SquaresFour,
  Trash,
  UploadSimple,
} from '@phosphor-icons/react';
import { InlineConfirmModal } from '../components/BrandMark';
import { PageSurface } from '../components/PageRenderer';
import { EmptyPublicationsCard } from '../components/WorkspaceShell';
import { formatRelativeDate, type EnrichedPublication } from '../lib/api';
import type { PublicationCategory } from '../types';

const CATEGORIES: ('All' | PublicationCategory)[] = [
  'All',
  'Magazine',
  'Newspaper',
  'Fashion',
  'Portfolio',
  'Brochure',
  'Report',
  'Poster',
];

export function ProjectsPage({
  publications,
  onOpenEditor,
  onNewPublication,
  onDuplicate,
  onDelete,
  onExportJson,
  onImportJsonFile,
  onBrowseTemplates,
}: {
  publications: EnrichedPublication[];
  onOpenEditor: (id: string) => void;
  onNewPublication: () => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onExportJson: (id: string, title: string) => void;
  onImportJsonFile: (file: File) => void;
  onBrowseTemplates: () => void;
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | PublicationCategory>('All');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'updated' | 'title' | 'pages'>('updated');
  const [deleteTarget, setDeleteTarget] = useState<EnrichedPublication | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publications
      .filter((p) => (category === 'All' ? true : p.category === category))
      .filter((p) =>
        !q
          ? true
          : p.title.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'pages') return (b.pageCount || 0) - (a.pageCount || 0);
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [publications, query, category, sortBy]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="caption-3 text-[var(--text-accent)] mb-1">Project library</p>
          <h1 className="heading-3 text-[var(--text-primary)]">All publications</h1>
          <p className="body-6 text-[var(--text-secondary)] mt-1">
            Organize, duplicate, export, and import editable LayoutLab JSON editions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportJsonFile(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-editorial-secondary button-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <UploadSimple size={15} />
            Import JSON
          </button>
          <button
            type="button"
            onClick={onNewPublication}
            className="btn-editorial-primary button-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus size={15} weight="bold" />
            New publication
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`button-xsm px-3 py-1.5 rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                category === cat
                  ? 'bg-[var(--surface-inverted)] text-[var(--text-inverted)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative">
            <MagnifyingGlass
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search editions"
              aria-label="Search publications"
              className="input-editorial pl-8 w-44 sm:w-56"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'updated' | 'title' | 'pages')}
            aria-label="Sort publications"
            className="input-editorial"
          >
            <option value="updated">Recent</option>
            <option value="title">Title A to Z</option>
            <option value="pages">Most pages</option>
          </select>
          <div className="flex items-center border border-[var(--border-primary)] rounded-md bg-[var(--surface-secondary)] p-0.5">
            <button
              type="button"
              onClick={() => setLayout('grid')}
              aria-label="Grid view"
              className={`p-1.5 rounded cursor-pointer ${layout === 'grid' ? 'bg-[var(--surface-primary-hover)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}
            >
              <SquaresFour size={16} />
            </button>
            <button
              type="button"
              onClick={() => setLayout('list')}
