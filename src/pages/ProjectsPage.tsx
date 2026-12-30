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
              aria-label="List view"
              className={`p-1.5 rounded cursor-pointer ${layout === 'list' ? 'bg-[var(--surface-primary-hover)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}
            >
              <Rows size={16} />
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        publications.length === 0 ? (
          <EmptyPublicationsCard onNew={onNewPublication} onBrowseTemplates={onBrowseTemplates} />
        ) : (
          <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-10 text-center space-y-2">
            <p className="title-2 text-[var(--text-primary)]">No matching publications</p>
            <p className="body-6 text-[var(--text-secondary)]">Clear your search filter to view all editions.</p>
          </div>
        )
      ) : layout === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((pub) => {
            const scale = pub.coverPage ? Math.min(240 / pub.coverPage.width, 200 / pub.coverPage.height) : 0.28;
            return (
              <article
                key={pub.id}
                className="bg-[var(--surface-primary)] border border-[var(--border-primary)] rounded-xl overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onOpenEditor(pub.id)}
                  className="h-[224px] bg-[var(--surface-desk)] flex items-center justify-center p-4 overflow-hidden border-b border-[var(--border-subtle)] cursor-pointer hover:opacity-95 transition-opacity"
                >
                  {pub.coverPage && (
                    <div className="shadow-sm border border-[#C3BCB0]">
                      <PageSurface page={pub.coverPage} elements={pub.coverElements || []} scale={scale} />
                    </div>
                  )}
                </button>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 caption-5 text-[var(--text-tertiary)] mb-1">
                      <span>{pub.category}</span>
                      <span>·</span>
                      <span className="tabular-nums">{pub.pageCount} pages</span>
                      <span>·</span>
                      <span>{pub.status}</span>
                    </div>
                    <h2 className="title-2 text-[var(--text-primary)] truncate">{pub.title}</h2>
                    <p className="caption-5 text-[var(--text-muted)] mt-0.5">
                      Updated {formatRelativeDate(pub.updatedAt)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)]">
                    <button
                      type="button"
                      onClick={() => onOpenEditor(pub.id)}
                      className="button-xsm text-[var(--text-accent)] hover:underline cursor-pointer"
                    >
                      Open in studio
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onDuplicate(pub.id)}
                        title="Duplicate publication"
                        aria-label={`Duplicate ${pub.title}`}
                        className="p-1.5 rounded text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Copy size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onExportJson(pub.id, pub.title)}
                        title="Export editable JSON"
                        aria-label={`Export JSON for ${pub.title}`}
                        className="p-1.5 rounded text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <DownloadSimple size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(pub)}
                        title="Delete publication"
                        aria-label={`Delete ${pub.title}`}
                        className="p-1.5 rounded text-[var(--text-secondary)] hover:bg-[var(--surface-error-subtle)] hover:text-[var(--text-error)] cursor-pointer"
                      >
                        <Trash size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-[var(--surface-primary)] border border-[var(--border-primary)] rounded-xl divide-y divide-[var(--border-subtle)] overflow-x-auto">
          {filtered.map((pub) => (
            <div key={pub.id} className="px-5 py-4 flex items-center justify-between gap-4 min-w-[560px]">
              <button
                type="button"
                onClick={() => onOpenEditor(pub.id)}
                className="text-left min-w-0 flex-1 cursor-pointer"
              >
                <p className="title-3 text-[var(--text-primary)] truncate">{pub.title}</p>
                <p className="caption-5 text-[var(--text-tertiary)]">
                  {pub.category} · Issue {pub.issueNumber} · {pub.status}
                </p>
              </button>
              <span className="caption-4 font-mono-num text-[var(--text-secondary)] w-20 text-right">
                {pub.pageCount} pages
              </span>
              <span className="caption-5 text-[var(--text-muted)] w-28 text-right tabular-nums">
                {formatRelativeDate(pub.updatedAt)}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenEditor(pub.id)}
                  className="btn-editorial-secondary button-xsm cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicate(pub.id)}
                  aria-label="Duplicate"
                  className="p-2 rounded text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] cursor-pointer"
                >
                  <Copy size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => onExportJson(pub.id, pub.title)}
                  aria-label="Export JSON"
                  className="p-2 rounded text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] cursor-pointer"
                >
                  <DownloadSimple size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(pub)}
                  aria-label="Delete"
                  className="p-2 rounded text-[var(--text-secondary)] hover:text-[var(--text-error)] hover:bg-[var(--surface-error-subtle)] cursor-pointer"
                >
                  <Trash size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {deleteTarget && (
        <InlineConfirmModal
          title={`Delete "${deleteTarget.title}"?`}
          description="All pages and elements belonging to this publication will be removed permanently. Export a JSON copy first if you want a backup."
          confirmLabel="Delete publication"
          danger
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => {
            onDelete(deleteTarget.id);
            setDeleteTarget(null);
          }}
        />
      )}
    </div>
  );
}
