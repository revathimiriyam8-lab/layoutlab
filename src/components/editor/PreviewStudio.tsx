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
