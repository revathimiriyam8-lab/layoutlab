import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  DownloadSimple,
  File,
  Minus,
  Plus,
  X,
} from '@phosphor-icons/react';
import { PageSurface } from '../PageRenderer';
import type { EditorialElement, EditorialPage, Publication } from '../../types';

export function PreviewStudio({
  publication,
  pages,
  elements,
  initialPageIndex = 0,
  onClose,
  onOpenExport,
}: {
  publication: Publication;
  pages: EditorialPage[];
  elements: EditorialElement[];
  initialPageIndex?: number;
  onClose: () => void;
  onOpenExport: () => void;
}) {
  const [spreadMode, setSpreadMode] = useState(pages.length > 1);
  const [pageIdx, setPageIdx] = useState(Math.max(0, Math.min(initialPageIndex, pages.length - 1)));
  const [zoom, setZoom] = useState(0.75);

  const goPrev = () => setPageIdx((i) => Math.max(0, i - (spreadMode && i > 1 ? 2 : 1)));
  const goNext = () =>
    setPageIdx((i) => Math.min(pages.length - 1, i + (spreadMode && i >= 1 ? 2 : 1)));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Determine visible pages (Cover solo on spread mode, pairs after)
  const visiblePages: EditorialPage[] = (() => {
    if (!pages[pageIdx]) return [];
    if (!spreadMode) return [pages[pageIdx]];
    if (pageIdx === 0) return [pages[0]];
    const leftIdx = pageIdx % 2 === 1 ? pageIdx : pageIdx - 1;
    const pair = [pages[leftIdx]];
    if (pages[leftIdx + 1]) pair.push(pages[leftIdx + 1]);
    return pair;
  })();

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#181818] text-[#F2EFE8]">
      {/* Top Bar */}
      <header className="h-14 px-4 md:px-6 border-b border-[#313131] flex items-center justify-between gap-4 bg-[#1F1F1F]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 button-sm text-[#C9C5BC] hover:text-white cursor-pointer"
          >
            <X size={18} />
            Close preview
          </button>
          <span className="text-[#524F49]">|</span>
          <h2 className="title-4 text-[#F2EFE8] truncate">{publication.title}</h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center border border-[#3A3A3A] rounded-md p-0.5 bg-[#181818]">
            <button
              type="button"
              onClick={() => setSpreadMode(false)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded button-xsm cursor-pointer ${
                !spreadMode ? 'bg-[#313131] text-white' : 'text-[#AAA69D]'
              }`}
            >
              <File size={13} />
              Single
            </button>
            <button
              type="button"
              onClick={() => setSpreadMode(true)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded button-xsm cursor-pointer ${
                spreadMode ? 'bg-[#313131] text-white' : 'text-[#AAA69D]'
              }`}
            >
              <BookOpen size={13} />
              Spread
            </button>
          </div>

          <div className="flex items-center gap-1 border border-[#3A3A3A] rounded-md px-1 bg-[#181818]">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.3, Number((z - 0.1).toFixed(2))))}
              aria-label="Zoom out"
              className="p-1.5 text-[#C9C5BC] hover:text-white cursor-pointer"
            >
              <Minus size={14} />
            </button>
            <span className="font-mono-num caption-4 w-11 text-center">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))}
              aria-label="Zoom in"
              className="p-1.5 text-[#C9C5BC] hover:text-white cursor-pointer"
            >
              <Plus size={14} />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenExport}
            className="btn-editorial-primary button-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <DownloadSimple size={15} weight="bold" />
            Export
          </button>
        </div>
      </header>

      {/* Center Stage */}
      <div className="flex-1 overflow-auto flex items-center justify-center p-8 relative">
        <div className="flex items-center justify-center shadow-2xl">
          {visiblePages.map((pg, idx) => (
            <div
              key={pg.id}
              className={idx === 1 ? 'border-l border-black/20' : ''}
            >
              <PageSurface
                page={pg}
                elements={elements.filter((e) => e.pageId === pg.id)}
                scale={zoom}
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={goPrev}
          disabled={pageIdx === 0}
          aria-label="Previous page"
          className="fixed left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#272727] border border-[#3A3A3A] flex items-center justify-center text-white disabled:opacity-30 hover:bg-[#313131] cursor-pointer"
        >
          <ArrowLeft size={18} />
        </button>
        <button
          type="button"
          onClick={goNext}
          disabled={pageIdx >= pages.length - 1}
          aria-label="Next page"
          className="fixed right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#272727] border border-[#3A3A3A] flex items-center justify-center text-white disabled:opacity-30 hover:bg-[#313131] cursor-pointer"
        >
          <ArrowRight size={18} />
        </button>
      </div>

      {/* Bottom Filmstrip */}
      <footer className="h-20 px-4 border-t border-[#313131] bg-[#1F1F1F] flex items-center justify-center gap-3 overflow-x-auto">
        {pages.map((pg, idx) => {
          const isCurrent = visiblePages.some((vp) => vp.id === pg.id);
          return (
            <button
              key={pg.id}
              type="button"
              onClick={() => setPageIdx(idx)}
              className={`shrink-0 flex flex-col items-center gap-1 p-1 rounded-md border transition-colors cursor-pointer ${
                isCurrent ? 'border-[#D6533D] bg-[#272727]' : 'border-transparent hover:border-[#3A3A3A]'
              }`}
            >
              <PageSurface
                page={pg}
                elements={elements.filter((e) => e.pageId === pg.id)}
                scale={36 / pg.height}
              />
              <span className="font-mono-num text-[10px] text-[#C9C5BC]">{idx + 1}</span>
            </button>
          );
        })}
      </footer>
    </div>
  );
}
