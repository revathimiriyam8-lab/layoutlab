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
