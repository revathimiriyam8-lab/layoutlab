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
