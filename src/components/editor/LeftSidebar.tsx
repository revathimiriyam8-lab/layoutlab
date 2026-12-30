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
                        </button>
                        <button
                          type="button"
                          disabled={idx === pages.length - 1}
                          onClick={() => onMovePage(pg.id, 1)}
                          aria-label="Move page down"
                          className="p-1 rounded hover:bg-[var(--surface-primary-hover)] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicatePage(pg.id)}
                          aria-label="Duplicate page"
                          className="p-1 rounded hover:bg-[var(--surface-primary-hover)] cursor-pointer"
                        >
                          <Copy size={12} />
                        </button>
                        {pages.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeletePage(pg.id)}
                            aria-label="Delete page"
                            className="p-1 rounded hover:bg-[var(--surface-error-subtle)] text-[var(--text-error)] cursor-pointer"
                          >
                            <Trash size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {tab === 'layers' && (
          <div className="space-y-1.5">
            <p className="caption-5 text-[var(--text-tertiary)] px-1 pb-1">
              Top layer renders in front. Hold Shift to select multiple layers.
            </p>
            {activePageElements.length === 0 ? (
              <div className="p-4 text-center rounded-lg border border-dashed border-[var(--border-primary)] caption-5 text-[var(--text-muted)]">
                This page has no elements yet.
              </div>
            ) : (
              activePageElements.map((el) => {
                const selected = selectedIds.includes(el.id);
                return (
                  <div
                    key={el.id}
                    className={`rounded-md border px-2 py-1.5 flex items-center gap-1.5 transition-colors ${
                      selected
                        ? 'border-[var(--border-accent)] bg-[var(--surface-accent-subtle)]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-secondary)] hover:border-[var(--border-primary)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => onSelectLayer(el.id, e.shiftKey)}
                      className="flex-1 text-left min-w-0 cursor-pointer"
                    >
                      <p className={`caption-4 truncate ${el.hidden ? 'opacity-45 line-through' : 'text-[var(--text-primary)]'}`}>
                        {el.name}
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)] capitalize">
                        {el.type}
                        {el.groupId ? ' · Grouped' : ''}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onReorderLayer(el.id, 'up')}
                      title="Bring forward"
                      className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onReorderLayer(el.id, 'down')}
                      title="Send backward"
                      className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <ArrowDown size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleLock(el.id)}
                      title={el.locked ? 'Unlock' : 'Lock'}
                      className={`p-1 cursor-pointer ${el.locked ? 'text-[var(--text-accent)]' : 'text-[var(--text-tertiary)]'}`}
                    >
                      {el.locked ? <Lock size={12} /> : <LockOpen size={12} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleHidden(el.id)}
                      title={el.hidden ? 'Show' : 'Hide'}
                      className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      {el.hidden ? <EyeSlash size={12} /> : <Eye size={12} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteLayer(el.id)}
                      title="Delete layer"
                      className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-error)] cursor-pointer"
                    >
                      <Trash size={12} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'assets' && (
          <div className="space-y-3">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              onChange={handleUploadChange}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="btn-editorial-primary button-xsm w-full inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <UploadSimple size={14} weight="bold" />
              {uploading ? 'Uploading...' : 'Upload local image'}
            </button>
            <p className="text-[11px] text-[var(--text-muted)]">PNG, JPEG, WebP, or GIF up to 10 MB.</p>

            <div className="grid grid-cols-2 gap-2">
              {assets.map((asset) => (
                <div
                  key={asset.id}
                  className="rounded-lg border border-[var(--border-primary)] bg-[var(--surface-secondary)] overflow-hidden group"
                >
                  <button
                    type="button"
                    onClick={() => onInsertAsset(asset)}
                    className="w-full aspect-[4/3] bg-[var(--surface-tertiary)] overflow-hidden block cursor-pointer"
                  >
                    <img
                      src={asset.url}
                      alt={asset.alt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </button>
                  <div className="p-1.5 flex items-center justify-between gap-1">
                    <span className="text-[10px] text-[var(--text-secondary)] truncate">{asset.name}</span>
                    {!asset.isBuiltIn && (
                      <button
                        type="button"
                        onClick={() => onDeleteAsset(asset.id)}
                        aria-label={`Remove ${asset.name}`}
                        className="text-[var(--text-muted)] hover:text-[var(--text-error)] cursor-pointer"
                      >
                        <Trash size={11} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'insert' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <h4 className="caption-3 text-[var(--text-accent)]">Editorial typography</h4>
              <div className="grid grid-cols-1 gap-1.5">
                {[
                  { id: 'masthead', label: 'Cover Masthead', desc: 'Bold display header' },
                  { id: 'heading', label: 'Headline Block', desc: 'Section lead headline' },
                  { id: 'dropcap-body', label: 'Drop Cap Essay', desc: 'Two column body text' },
                  { id: 'body', label: 'Body Paragraph', desc: 'Single column copy' },
                  { id: 'quote', label: 'Pull Quote', desc: 'Rule accented quote' },
                  { id: 'caption', label: 'Figure Caption', desc: 'Image credit note' },
                  { id: 'folio', label: 'Page Folio', desc: 'Running header / number' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onInsertPreset(item.id)}
                    className="text-left px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--surface-secondary)] hover:border-[var(--border-accent)] transition-colors cursor-pointer"
                  >
                    <p className="caption-4 text-[var(--text-primary)]">{item.label}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">{item.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
              <h4 className="caption-3 text-[var(--text-accent)]">Shapes and dividers</h4>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'rule-h', label: 'Horizontal rule' },
                  { id: 'rule-v', label: 'Vertical rule' },
                  { id: 'double-rule', label: 'Double rule' },
                  { id: 'rect', label: 'Color block' },
                  { id: 'ellipse', label: 'Circle' },
                  { id: 'pill', label: 'Pill shape' },
                  { id: 'arch', label: 'Arch shape' },
                  { id: 'frame', label: 'Outline frame' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onInsertPreset(item.id)}
                    className="px-2.5 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--surface-secondary)] hover:border-[var(--border-accent)] caption-5 text-[var(--text-primary)] cursor-pointer text-center"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'templates' && (
          <div className="space-y-3">
            <p className="caption-5 text-[var(--text-tertiary)]">
              Apply a cover composition to this page or append as a new page.
            </p>
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                className="rounded-lg border border-[var(--border-primary)] bg-[var(--surface-secondary)] overflow-hidden"
              >
                {tpl.coverPreviewUrl && (
                  <div className="h-24 bg-[var(--surface-tertiary)] overflow-hidden">
                    <img
                      src={tpl.coverPreviewUrl}
                      alt={tpl.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-2.5 space-y-2">
                  <div>
                    <p className="caption-4 text-[var(--text-primary)]">{tpl.name}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">{tpl.category} · {tpl.dimensionsLabel}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onApplyTemplatePage(tpl, 'replace')}
                      className="btn-editorial-secondary button-xsm py-1 cursor-pointer"
                    >
                      Replace page
                    </button>
                    <button
                      type="button"
                      onClick={() => onApplyTemplatePage(tpl, 'append')}
                      className="btn-editorial-primary button-xsm py-1 cursor-pointer"
                    >
                      Append page
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
