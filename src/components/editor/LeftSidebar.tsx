import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeSlash,
  FilePlus,
  Image as ImageIcon,
  Lock,
  LockOpen,
  Plus,
  Shapes,
  SquaresFour,
  Stack,
  Trash,
  UploadSimple,
} from '@phosphor-icons/react';
import { PageSurface } from '../PageRenderer';
import type {
  EditorialAsset,
  EditorialElement,
  EditorialPage,
  PublicationTemplate,
} from '../../types';

export type LeftSidebarTab = 'pages' | 'layers' | 'assets' | 'insert' | 'templates';

export function LeftSidebar({
  tab,
  onChangeTab,
  pages,
  activePageId,
  elements,
  selectedIds,
  assets,
  templates,
  onSelectPage,
  onAddPage,
  onDuplicatePage,
  onDeletePage,
  onMovePage,
  onSelectLayer,
  onToggleLock,
  onToggleHidden,
  onReorderLayer,
  onDeleteLayer,
  onUploadAsset,
  onInsertAsset,
  onDeleteAsset,
  onInsertPreset,
  onApplyTemplatePage,
}: {
  tab: LeftSidebarTab;
  onChangeTab: (t: LeftSidebarTab) => void;
  pages: EditorialPage[];
  activePageId: string;
  elements: EditorialElement[];
  selectedIds: string[];
  assets: EditorialAsset[];
  templates: PublicationTemplate[];
  onSelectPage: (id: string) => void;
  onAddPage: () => void;
  onDuplicatePage: (id: string) => void;
  onDeletePage: (id: string) => void;
  onMovePage: (id: string, dir: -1 | 1) => void;
  onSelectLayer: (id: string, additive: boolean) => void;
  onToggleLock: (id: string) => void;
  onToggleHidden: (id: string) => void;
  onReorderLayer: (id: string, dir: 'up' | 'down') => void;
  onDeleteLayer: (id: string) => void;
  onUploadAsset: (file: File) => Promise<void>;
  onInsertAsset: (asset: EditorialAsset) => void;
  onDeleteAsset: (id: string) => void;
  onInsertPreset: (preset: string) => void;
  onApplyTemplatePage: (tpl: PublicationTemplate, mode: 'replace' | 'append') => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const activePageElements = [...elements]
    .filter((e) => e.pageId === activePageId)
    .sort((a, b) => b.zIndex - a.zIndex);

  const tabs: { id: LeftSidebarTab; label: string; icon: typeof Stack }[] = [
    { id: 'pages', label: 'Pages', icon: FilePlus },
    { id: 'layers', label: 'Layers', icon: Stack },
    { id: 'assets', label: 'Assets', icon: ImageIcon },
    { id: 'insert', label: 'Library', icon: Shapes },
    { id: 'templates', label: 'Templates', icon: SquaresFour },
  ];

  const handleUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await onUploadAsset(file);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="flex flex-col h-full bg-[var(--surface-primary)] border-r border-[var(--border-primary)]">
      {/* Tab Bar */}
      <div className="grid grid-cols-5 border-b border-[var(--border-subtle)] bg-[var(--surface-secondary)]">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeTab(t.id)}
              title={t.label}
              className={`py-2.5 flex flex-col items-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'text-[var(--text-accent)] bg-[var(--surface-primary)] border-b-2 border-[var(--border-accent)]'
                  : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon size={16} weight={active ? 'fill' : 'regular'} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {tab === 'pages' && (
          <>
            <button
              type="button"
              onClick={onAddPage}
              className="btn-editorial-primary button-xsm w-full inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus size={14} weight="bold" />
              Add new page
            </button>

            <div className="space-y-2.5">
              {pages.map((pg, idx) => {
                const active = pg.id === activePageId;
                const scale = Math.min(180 / pg.width, 130 / pg.height);
                return (
                  <div
                    key={pg.id}
                    className={`rounded-lg border p-2 transition-colors ${
                      active
                        ? 'border-[var(--border-accent)] bg-[var(--surface-accent-subtle)]'
                        : 'border-[var(--border-primary)] bg-[var(--surface-secondary)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectPage(pg.id)}
                      className="w-full flex flex-col items-center gap-2 cursor-pointer"
                    >
                      <div className="shadow-sm border border-[#C3BCB0] overflow-hidden">
                        <PageSurface
                          page={pg}
                          elements={elements.filter((e) => e.pageId === pg.id)}
                          scale={scale}
                        />
                      </div>
                    </button>
                    <div className="mt-2 flex items-center justify-between gap-1">
                      <div className="min-w-0">
                        <p className="caption-4 text-[var(--text-primary)] truncate">
                          {idx + 1}. {pg.name}
                        </p>
                        {pg.isCover && (
                          <span className="text-[10px] text-[var(--text-accent)]">Cover page</span>
                        )}
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMovePage(pg.id, -1)}
                          aria-label="Move page up"
                          className="p-1 rounded hover:bg-[var(--surface-primary-hover)] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp size={12} />
