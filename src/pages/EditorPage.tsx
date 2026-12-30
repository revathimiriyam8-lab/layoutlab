import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowClockwise,
  ArrowLeft,
  ArrowRight,
  Circle,
  DownloadSimple,
  Eye,
  FrameCorners,
  GridFour,
  Hand,
  Image as ImageIcon,
  Keyboard,
  Magnet,
  Minus,
  Moon,
  Plus,
  Quotes,
  Rectangle,
  Ruler,
  Selection,
  Square,
  Sun,
  TextH,
  TextT,
  X,
} from '@phosphor-icons/react';
import { EditorialElementView } from '../components/PageRenderer';
import { ExportModal } from '../components/editor/ExportModal';
import { InspectorPanel } from '../components/editor/InspectorPanel';
import { LeftSidebar, type LeftSidebarTab } from '../components/editor/LeftSidebar';
import { PreviewStudio } from '../components/editor/PreviewStudio';
import { api, ApiError, makeClientId } from '../lib/api';
import {
  DEFAULT_GRID,
  type DesignSystem,
  type EditorTool,
  type EditorialAsset,
  type EditorialElement,
  type EditorialPage,
  type GridConfig,
  type Publication,
  type PublicationTemplate,
  type UserPreferences,
} from '../types';

interface DocSnapshot {
  pages: EditorialPage[];
  elements: EditorialElement[];
}

interface SnapGuide {
  orientation: 'horizontal' | 'vertical';
  position: number;
}

const MAX_HISTORY = 50;

function draftKey(pubId: string) {
  return `layoutlab_recovery_${pubId}`;
}

export function EditorPage({
  publicationId,
  templates,
  designSystems,
  preferences,
  onToggleTheme,
  onBackDashboard,
  onNotify,
}: {
  publicationId: string;
  templates: PublicationTemplate[];
  designSystems: DesignSystem[];
  preferences: UserPreferences;
  onToggleTheme: () => void;
  onBackDashboard: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [publication, setPublication] = useState<Publication | null>(null);
  const [pages, setPages] = useState<EditorialPage[]>([]);
  const [elements, setElements] = useState<EditorialElement[]>([]);
  const [assets, setAssets] = useState<EditorialAsset[]>([]);

  const [activePageId, setActivePageId] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [tool, setTool] = useState<EditorTool>('select');
  const [leftTab, setLeftTab] = useState<LeftSidebarTab>('pages');
  const [zoom, setZoom] = useState(0.8);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showRulers, setShowRulers] = useState(preferences.showRulersByDefault);
  const [showGrid, setShowGrid] = useState(preferences.showGridByDefault);
  const [snapEnabled, setSnapEnabled] = useState(preferences.snapEnabled);

  const [history, setHistory] = useState<DocSnapshot[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [clipboard, setClipboard] = useState<EditorialElement[]>([]);

  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'dirty' | 'error'>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [recoveryDraft, setRecoveryDraft] = useState<{ savedAt: string; pages: EditorialPage[]; elements: EditorialElement[]; title: string } | null>(null);

  const [showPreview, setShowPreview] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);

  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [marquee, setMarquee] = useState<{ startX: number; startY: number; curX: number; curY: number } | null>(null);

  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);

  const pageNodeRef = useRef<HTMLDivElement | null>(null);
  const autosaveTimer = useRef<number | null>(null);
  const skipFirstAutosave = useRef(true);
  const dragStateRef = useRef<{
    kind: 'move' | 'resize' | 'rotate' | 'pan' | 'marquee';
    startClientX: number;
    startClientY: number;
    originPan?: { x: number; y: number };
    handle?: string;
    initialEls?: Record<string, { x: number; y: number; width: number; height: number; rotation: number }>;
    centerX?: number;
    centerY?: number;
    marqueeStart?: { x: number; y: number };
  } | null>(null);

  const activeDS = designSystems[0] ?? null;

  // Initial load
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setLoadError(null);
    Promise.all([api.getPublication(publicationId), api.listAssets()])
      .then(([doc, astRes]) => {
        if (!mounted) return;
        setPublication(doc.publication);
        setPages(doc.pages);
        setElements(doc.elements);
        setAssets(astRes.assets);
        setActivePageId(doc.pages[0]?.id ?? '');
        setHistory([{ pages: doc.pages, elements: doc.elements }]);
        setHistoryIndex(0);
        setLastSavedAt(doc.publication.updatedAt);
        skipFirstAutosave.current = true;

        // Check local recovery draft
        try {
          const raw = localStorage.getItem(draftKey(publicationId));
          if (raw) {
            const parsed = JSON.parse(raw);
            if (
              parsed &&
              parsed.savedAt &&
              new Date(parsed.savedAt).getTime() > new Date(doc.publication.updatedAt).getTime() + 5000
            ) {
              setRecoveryDraft(parsed);
            }
          }
        } catch {
          // Ignore malformed draft
        }
      })
      .catch((err) => {
        if (!mounted) return;
        setLoadError(err instanceof ApiError ? err.message : 'Could not load publication.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [publicationId]);

  const activePage = useMemo(
    () => pages.find((p) => p.id === activePageId) ?? pages[0] ?? null,
    [pages, activePageId]
  );

  const activePageElements = useMemo(
    () =>
      elements
        .filter((el) => activePage && el.pageId === activePage.id)
        .sort((a, b) => a.zIndex - b.zIndex),
    [elements, activePage]
  );

  const selectedElements = useMemo(
    () => activePageElements.filter((el) => selectedIds.includes(el.id)),
    [activePageElements, selectedIds]
  );

  const pushHistory = useCallback(
    (nextPages: EditorialPage[], nextElements: EditorialElement[]) => {
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        const updated = [...sliced, { pages: nextPages, elements: nextElements }];
        return updated.slice(-MAX_HISTORY);
      });
      setHistoryIndex((i) => Math.min(i + 1, MAX_HISTORY - 1));
    },
    [historyIndex]
  );

  const commitDoc = useCallback(
    (nextPages: EditorialPage[], nextElements: EditorialElement[], recordHistory = true) => {
      setPages(nextPages);
      setElements(nextElements);
      setSaveState('dirty');
      if (recordHistory) {
        pushHistory(nextPages, nextElements);
      }
      if (publication) {
        try {
          localStorage.setItem(
            draftKey(publication.id),
            JSON.stringify({
              savedAt: new Date().toISOString(),
