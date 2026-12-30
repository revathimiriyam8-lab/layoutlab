import React, { useRef, useState } from 'react';
import {
  DownloadSimple,
  FileCode,
  FileImage,
  FilePdf,
  FileText,
  X,
} from '@phosphor-icons/react';
import { PageSurface } from '../PageRenderer';
import { api, slugifyFilename } from '../../lib/api';
import {
  downloadJsonBundle,
  downloadNodePng,
  downloadPageSvg,
  exportPublicationPdf,
} from '../../lib/exporters';
import type { EditorialElement, EditorialPage, Publication, PublicationBundle } from '../../types';

export function ExportModal({
  publication,
  pages,
  elements,
  activePageId,
  onClose,
  onNotify,
}: {
  publication: Publication;
  pages: EditorialPage[];
  elements: EditorialElement[];
  activePageId: string;
  onClose: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [format, setFormat] = useState<'PDF' | 'PNG' | 'SVG' | 'JSON'>('PDF');
  const [scope, setScope] = useState<'all' | 'current'>('all');
  const [pixelRatio, setPixelRatio] = useState<1 | 2 | 3>(2);
  const [includeCropMarks, setIncludeCropMarks] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const pageRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const activePage = pages.find((p) => p.id === activePageId) ?? pages[0];
  const targetPages = scope === 'all' ? pages : activePage ? [activePage] : [];

  const handleExport = async () => {
    setExporting(true);
    setProgress(null);
    try {
      if (format === 'JSON') {
        const { userId: _ignored, ...pubClean } = publication;
        const bundle: PublicationBundle = {
          schemaVersion: '1.0.0',
          exportedAt: new Date().toISOString(),
          appName: 'LayoutLab',
          publication: pubClean,
          pages,
          elements,
        };
        downloadJsonBundle(bundle, publication.title);
        await api.logExport('JSON', publication.title, publication.id).catch(() => undefined);
        onNotify('success', `Exported editable JSON for "${publication.title}".`);
        onClose();
        return;
      }

      if (format === 'SVG') {
        const pg = activePage;
        if (!pg) throw new Error('No page available to export.');
        const pgEls = elements.filter((e) => e.pageId === pg.id);
        downloadPageSvg(pg, pgEls, publication.title);
        await api.logExport('SVG', publication.title, publication.id).catch(() => undefined);
        onNotify('success', `Exported vector SVG for "${pg.name}".`);
        onClose();
        return;
      }

      if (format === 'PNG') {
        const pg = activePage;
        if (!pg) throw new Error('No page available to export.');
        const node = pageRefs.current.get(pg.id);
        if (!node) throw new Error('Could not prepare page canvas for PNG export.');
        await downloadNodePng(
          node,
          `${slugifyFilename(publication.title)}_${slugifyFilename(pg.name)}.png`,
          pixelRatio,
          pg.backgroundColor
        );
        await api.logExport('PNG', publication.title, publication.id).catch(() => undefined);
        onNotify('success', `Exported ${pixelRatio}x PNG for "${pg.name}".`);
        onClose();
        return;
      }

      if (format === 'PDF') {
        await exportPublicationPdf({
          title: publication.title,
          pages: targetPages,
          getPageNode: (pageId) => pageRefs.current.get(pageId) ?? null,
          includeCropMarks,
          onProgress: (current, total) => setProgress({ current, total }),
        });
        await api.logExport('PDF', publication.title, publication.id).catch(() => undefined);
        onNotify('success', `Exported PDF (${targetPages.length} ${targetPages.length === 1 ? 'page' : 'pages'}).`);
        onClose();
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Export failed. Please try again.');
    } finally {
      setExporting(false);
      setProgress(null);
    }
  };

  const options: { id: 'PDF' | 'PNG' | 'SVG' | 'JSON'; label: string; desc: string; icon: typeof FilePdf }[] = [
    { id: 'PDF', label: 'PDF Document', desc: 'Ordered pages with exact mm dimensions', icon: FilePdf },
    { id: 'PNG', label: 'PNG Image', desc: 'High DPI export of the current page', icon: FileImage },
    { id: 'SVG', label: 'Vector SVG', desc: 'Editable text, shapes, lines, and masks', icon: FileCode },
    { id: 'JSON', label: 'Editable JSON', desc: 'Full LayoutLab project bundle backup', icon: FileText },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-xl bg-[var(--surface-secondary)] border border-[var(--border-primary)] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div>
            <h2 className="heading-6 text-[var(--text-primary)]">Export studio</h2>
            <p className="caption-5 text-[var(--text-tertiary)]">
              {publication.title} · {pages.length} {pages.length === 1 ? 'page' : 'pages'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export studio"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Format Picker */}
          <div className="grid grid-cols-2 gap-3">
            {options.map((opt) => {
              const Icon = opt.icon;
              const active = format === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFormat(opt.id)}
                  className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--surface-accent-subtle)] border-[var(--border-accent)]'
                      : 'bg-[var(--surface-primary)] border-[var(--border-primary)] hover:border-[var(--text-tertiary)]'
                  }`}
                >
                  <div className="flex items-center gap-2 title-4 text-[var(--text-primary)] mb-1">
                    <Icon size={18} className={active ? 'text-[var(--text-accent)]' : ''} />
                    {opt.label}
                  </div>
                  <p className="caption-5 text-[var(--text-tertiary)]">{opt.desc}</p>
                </button>
              );
            })}
          </div>

          {/* Format Options */}
          {format === 'PDF' && (
            <div className="space-y-3 rounded-lg bg-[var(--surface-primary)] border border-[var(--border-subtle)] p-4">
              <div className="flex items-center justify-between gap-4">
                <span className="title-5 text-[var(--text-primary)]">Pages to include</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setScope('all')}
                    className={`button-xsm px-2.5 py-1 rounded border cursor-pointer ${
                      scope === 'all'
                        ? 'bg-[var(--surface-inverted)] text-[var(--text-inverted)] border-[var(--surface-inverted)]'
                        : 'bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-primary)]'
                    }`}
                  >
                    All ({pages.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setScope('current')}
                    className={`button-xsm px-2.5 py-1 rounded border cursor-pointer ${
                      scope === 'current'
                        ? 'bg-[var(--surface-inverted)] text-[var(--text-inverted)] border-[var(--surface-inverted)]'
                        : 'bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-primary)]'
                    }`}
                  >
                    Current page
                  </button>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 body-6 text-[var(--text-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeCropMarks}
                  onChange={(e) => setIncludeCropMarks(e.target.checked)}
                  className="accent-[#D6533D]"
                />
                Include print trim and crop marks (8 mm bleed margin)
              </label>
              <p className="caption-5 text-[var(--text-tertiary)]">
                Each page is placed in exact document order using its configured millimetre dimensions ({activePage?.widthMm} × {activePage?.heightMm} mm). PDF pages are rasterized at 2x resolution for layout fidelity; use SVG or JSON when you need editable text layers.
              </p>
            </div>
          )}

          {format === 'PNG' && (
            <div className="space-y-3 rounded-lg bg-[var(--surface-primary)] border border-[var(--border-subtle)] p-4">
              <div className="flex items-center justify-between gap-4">
                <span className="title-5 text-[var(--text-primary)]">Resolution scale</span>
                <div className="flex items-center gap-2">
                  {([1, 2, 3] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setPixelRatio(r)}
                      className={`button-xsm px-2.5 py-1 rounded border font-mono-num cursor-pointer ${
                        pixelRatio === r
                          ? 'bg-[var(--surface-inverted)] text-[var(--text-inverted)] border-[var(--surface-inverted)]'
                          : 'bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-primary)]'
                      }`}
                    >
                      {r}x
                    </button>
                  ))}
                </div>
              </div>
              <p className="caption-5 text-[var(--text-tertiary)]">
                Exports &quot;{activePage?.name}&quot; at {activePage ? activePage.width * pixelRatio : 0} × {activePage ? activePage.height * pixelRatio : 0} pixels.
              </p>
            </div>
          )}

          {format === 'SVG' && (
            <div className="rounded-lg bg-[var(--surface-primary)] border border-[var(--border-subtle)] p-4">
              <p className="caption-5 text-[var(--text-secondary)]">
                Exports &quot;{activePage?.name}&quot; as native vector SVG preserving live editable text nodes, vector rectangles, ellipses, hairline rules, and clipped image masks. Note that CSS multi column flow converts to wrapped text spans.
              </p>
            </div>
          )}

          {format === 'JSON' && (
            <div className="rounded-lg bg-[var(--surface-primary)] border border-[var(--border-subtle)] p-4">
              <p className="caption-5 text-[var(--text-secondary)]">
                Exports the complete structured document model ({pages.length} pages, {elements.length} elements, grid configs, guides, and typography styles) so it can be re imported into any LayoutLab workspace.
              </p>
            </div>
          )}

          {progress && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between caption-5 text-[var(--text-secondary)]">
                <span>Rendering page {progress.current} of {progress.total}</span>
                <span className="font-mono-num">{Math.round((progress.current / progress.total) * 100)}%</span>
              </div>
              <div className="w-full h-1.5 bg-[var(--surface-tertiary)] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#D6533D] transition-all duration-200"
                  style={{ width: `${(progress.current / progress.total) * 100}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-editorial-secondary button-sm cursor-pointer">
              Cancel
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={handleExport}
              className="btn-editorial-primary button-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <DownloadSimple size={16} weight="bold" />
              {exporting ? 'Exporting...' : `Download ${format}`}
            </button>
          </div>
        </div>
      </div>

      {/* Offscreen Print-Clean DOM Stage for Crisp PDF/PNG Captures */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-12000px',
          top: 0,
          pointerEvents: 'none',
          opacity: 1,
        }}
      >
        {pages.map((pg) => (
          <PageSurface
            key={pg.id}
            ref={(el) => {
              if (el) pageRefs.current.set(pg.id, el);
              else pageRefs.current.delete(pg.id);
            }}
            page={pg}
            elements={elements.filter((e) => e.pageId === pg.id)}
            scale={1}
          />
        ))}
      </div>
    </div>
  );
}
