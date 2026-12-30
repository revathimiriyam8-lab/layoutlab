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
              title: publication.title,
              pages: nextPages,
              elements: nextElements,
            })
          );
        } catch {
          // Quota full fallback
        }
      }
    },
    [pushHistory, publication]
  );

  const saveNow = useCallback(async () => {
    if (!publication) return;
    setSaveState('saving');
    try {
      const res = await api.savePublication(publication.id, {
        publication: {
          title: publication.title,
          subtitle: publication.subtitle,
          category: publication.category,
          issueNumber: publication.issueNumber,
          status: publication.status,
        },
        pages,
        elements,
      });
      setSaveState('saved');
      setLastSavedAt(res.savedAt);
      try {
        localStorage.removeItem(draftKey(publication.id));
      } catch {
        // ignore
      }
    } catch {
      setSaveState('error');
    }
  }, [publication, pages, elements]);

  // Debounced autosave
  useEffect(() => {
    if (!publication || loading) return;
    if (skipFirstAutosave.current) {
      skipFirstAutosave.current = false;
      return;
    }
    if (saveState !== 'dirty') return;
    if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
    autosaveTimer.current = window.setTimeout(() => {
      void saveNow();
    }, Math.max(2000, preferences.autosaveSeconds * 1000));
    return () => {
      if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
    };
  }, [pages, elements, publication?.title, saveState, loading, preferences.autosaveSeconds, saveNow, publication]);

  const handleUndo = useCallback(() => {
    if (historyIndex <= 0) return;
    const prev = history[historyIndex - 1];
    if (!prev) return;
    setHistoryIndex((i) => i - 1);
    setPages(prev.pages);
    setElements(prev.elements);
    setSaveState('dirty');
  }, [history, historyIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const next = history[historyIndex + 1];
    if (!next) return;
    setHistoryIndex((i) => i + 1);
    setPages(next.pages);
    setElements(next.elements);
    setSaveState('dirty');
  }, [history, historyIndex]);

  const updatePage = useCallback(
    (patch: Partial<EditorialPage>, gridPatch?: Partial<GridConfig>) => {
      if (!activePage) return;
      const nextPages = pages.map((pg) =>
        pg.id === activePage.id
          ? {
              ...pg,
              ...patch,
              grid: gridPatch ? { ...pg.grid, ...gridPatch } : pg.grid,
              updatedAt: new Date().toISOString(),
            }
          : pg
      );
      commitDoc(nextPages, elements, true);
    },
    [activePage, pages, elements, commitDoc]
  );

  const updateElements = useCallback(
    (ids: string[], updater: (el: EditorialElement) => Partial<EditorialElement>, record = true) => {
      const idSet = new Set(ids);
      const now = new Date().toISOString();
      const nextEls = elements.map((el) =>
        idSet.has(el.id) ? { ...el, ...updater(el), updatedAt: now } : el
      );
      commitDoc(pages, nextEls, record);
    },
    [elements, pages, commitDoc]
  );

  const maxZ = activePageElements.reduce((m, e) => Math.max(m, e.zIndex), 0);

  const insertElement = useCallback(
    (partial: Omit<EditorialElement, 'id' | 'pageId' | 'publicationId' | 'zIndex' | 'createdAt' | 'updatedAt'>) => {
      if (!activePage || !publication) return;
      const ts = new Date().toISOString();
      const newEl: EditorialElement = {
        ...partial,
        id: makeClientId('el'),
        pageId: activePage.id,
        publicationId: publication.id,
        zIndex: maxZ + 1,
        createdAt: ts,
        updatedAt: ts,
      };
      commitDoc(pages, [...elements, newEl], true);
      setSelectedIds([newEl.id]);
      setTool('select');
    },
    [activePage, publication, maxZ, pages, elements, commitDoc]
  );

  const insertPreset = useCallback(
    (preset: string) => {
      if (!activePage) return;
      const m = activePage.grid.marginLeft;
      const contentW = Math.max(120, activePage.width - m - activePage.grid.marginRight);
      const fallbackImg = assets[0]?.url || '/src/assets/images/editorial_architecture_cover_1798433191299.jpg';

      switch (preset) {
        case 'masthead':
          insertElement({
            type: 'heading',
            name: 'Cover Masthead',
            x: m,
            y: 64,
            width: contentW,
            height: 88,
            rotation: 0,
            locked: false,
            hidden: false,
            groupId: null,
            content: 'MONOGRAPH',
            style: { fontFamily: 'Manrope', fontSize: 68, fontWeight: 700, lineHeight: 0.96, letterSpacing: -0.04, color: '#24231F' },
          });
          break;
        case 'issue':
          insertElement({
            type: 'folio',
            name: 'Issue Stamp',
            x: m,
            y: 30,
            width: contentW,
            height: 20,
            rotation: 0,
            locked: false,
            hidden: false,
            groupId: null,
            content: `Issue ${publication?.issueNumber || '01'}   ·   Autumn 2026   ·   Print Edition`,
            style: { fontFamily: 'Manrope', fontSize: 10, fontWeight: 500, letterSpacing: 0.04, color: '#524F49' },
          });
          break;
        case 'headline':
          insertElement({
            type: 'heading',
            name: 'Headline Block',
            x: m,
            y: 120,
            width: contentW,
            height: 84,
            rotation: 0,
            locked: false,
            hidden: false,
            groupId: null,
            content: 'Spaces defined by measured daylight',
            style: { fontFamily: 'Manrope', fontSize: 36, fontWeight: 600, lineHeight: 1.08, letterSpacing: -0.02, color: '#24231F' },
          });
          break;
        case 'dropcap-body':
          insertElement({
            type: 'text',
            name: 'Two Column Essay',
            x: m,
            y: 240,
            width: contentW,
            height: 200,
            rotation: 0,
            locked: false,
            hidden: false,
            groupId: null,
            content: 'Typography establishes rhythm before a reader notices the words. Generous gutters and calm paper margins slow the eye so ideas settle clearly on the spread.\n\nWhen imagery and prose share a single proportional grid, even dense essays stay welcoming across long reading sessions.',
            style: { fontFamily: 'Manrope', fontSize: 11, fontWeight: 400, lineHeight: 1.65, color: '#24231F', textColumns: 2, textColumnGap: 20, dropCap: true },
          });
          break;
        case 'body':
          insertElement({
            type: 'text',
            name: 'Body Paragraph',
            x: m,
            y: 220,
            width: Math.min(320, contentW),
            height: 110,
            rotation: 0,
            locked: false,
            hidden: false,
            groupId: null,
            content: 'Double click this text frame to write your paragraph, then refine size, tracking, line height, and column flow from the Typography panel.',
            style: { fontFamily: 'Manrope', fontSize: 12, fontWeight: 400, lineHeight: 1.6, color: '#24231F' },
          });
          break;
        case 'quote':
          insertElement({
            type: 'quote',
            name: 'Pull Quote',
            x: m,
            y: 320,
            width: Math.min(340, contentW),
            height: 140,
            rotation: 0,
            locked: false,
            hidden: false,
            groupId: null,
            content: 'Good proportion holds still when trends have moved on.',
            style: { fontFamily: 'Manrope', fontSize: 22, fontWeight: 500, lineHeight: 1.3, color: '#24231F', attribution: 'Editor Note' },
          });
          break;
        case 'caption':
          insertElement({
            type: 'caption',
            name: 'Figure Caption',
            x: m,
            y: 460,
            width: Math.min(300, contentW),
            height: 28,
            rotation: 0,
            locked: false,
            hidden: false,
            groupId: null,
            content: 'Fig. 02 View across the north gallery hall.',
            style: { fontFamily: 'Manrope', fontSize: 10, fontWeight: 500, color: '#6E6A62' },
          });
          break;
        case 'folio':
          insertElement({
            type: 'folio',
            name: 'Page Folio',
            x: m,
            y: activePage.height - 42,
            width: contentW,
            height: 20,
            rotation: 0,
            locked: false,
            hidden: false,
            groupId: null,
            content: `0${activePage.order + 1}   ·   ${publication?.title || 'LayoutLab'}`,
            style: { fontFamily: 'Geist Mono', fontSize: 10, fontWeight: 500, color: '#524F49' },
          });
          break;
        case 'index':
          insertElement({
            type: 'caption',
            name: 'Story Index',
            x: m,
            y: 480,
            width: 180,
            height: 140,
            rotation: 0,
            locked: false,
            hidden: false,
            groupId: null,
            content: '01 Civic Daylight\n02 Stoneware Forms\n03 Reading Rooms\n04 Notes on Paper',
            style: { fontFamily: 'Manrope', fontSize: 11, fontWeight: 500, lineHeight: 1.9, color: '#24231F' },
          });
          break;
        case 'cover-photo':
          insertElement({
            type: 'image',
            name: 'Cover Feature Image',
            x: 0,
            y: 0,
            width: activePage.width,
            height: activePage.height,
            rotation: 0,
            locked: false,
            hidden: false,
            groupId: null,
            content: '',
            assetUrl: fallbackImg,
            assetAlt: 'Editorial cover photograph',
            style: { objectFit: 'cover', cropZoom: 1, cropX: 50, cropY: 50, opacity: 1 },
          });
          break;
        case 'rule-h':
          insertElement({
            type: 'line',
            name: 'Horizontal Rule',
            x: m,
            y: 180,
            width: contentW,
            height: 2,
            rotation: 0,
            locked: false,
            hidden: false,
            groupId: null,
            content: '',
            style: { backgroundColor: '#24231F', strokeWidth: 2, lineDirection: 'horizontal' },
          });
          break;
        case 'rule-v':
          insertElement({
            type: 'line',
            name: 'Vertical Rule',
            x: activePage.width / 2,
            y: m,
            width: 2,
            height: 260,
            rotation: 0,
            locked: false,
            hidden: false,
            groupId: null,
            content: '',
            style: { backgroundColor: '#AAA69D', strokeWidth: 1, lineDirection: 'vertical' },
          });
          break;
        case 'double-rule':
          insertElement({
            type: 'shape',
            name: 'Double Rule',
            x: m,
            y: 160,
            width: contentW,
            height: 12,
            rotation: 0,
            locked: false,
            hidden: false,
            groupId: null,
            content: '',
            style: { shapeKind: 'double-rule', backgroundColor: '#24231F' },
          });
          break;
        case 'rect':
          insertElement({
            type: 'shape',
            name: 'Color Block',
            x: m,
            y: 200,
            width: 180,
            height: 120,
            rotation: 0,
            locked: false,
            hidden: false,
            groupId: null,
            content: '',
            style: { shapeKind: 'rect', backgroundColor: '#D6533D' },
          });
          break;
        case 'ellipse':
          insertElement({
            type: 'shape',
            name: 'Circle',
            x: m + 40,
            y: 200,
            width: 140,
            height: 140,
            rotation: 0,
            locked: false,
            hidden: false,
            groupId: null,
            content: '',
            style: { shapeKind: 'ellipse', backgroundColor: '#D6533D' },
          });
          break;
        case 'pill':
          insertElement({
            type: 'shape',
            name: 'Pill Shape',
            x: m,
            y: 200,
            width: 160,
            height: 54,
            rotation: 0,
            locked: false,
            hidden: false,
            groupId: null,
            content: '',
            style: { shapeKind: 'pill', backgroundColor: '#24231F' },
          });
          break;
        case 'arch':
          insertElement({
            type: 'shape',
            name: 'Arch Block',
            x: m,
            y: 200,
            width: 140,
            height: 190,
            rotation: 0,
            locked: false,
            hidden: false,
            groupId: null,
            content: '',
            style: { shapeKind: 'arch', backgroundColor: '#AAA69D' },
          });
          break;
        case 'frame':
          insertElement({
            type: 'frame',
            name: 'Outline Frame',
            x: m,
            y: 200,
            width: 240,
            height: 180,
            rotation: 0,
            locked: false,
            hidden: false,
            groupId: null,
            content: '',
            style: { shapeKind: 'rect', backgroundColor: 'transparent', borderColor: '#24231F', borderWidth: 1 },
          });
          break;
        default:
          break;
      }
    },
    [activePage, publication, assets, insertElement]
  );

  // Page management
  const handleAddPage = () => {
    if (!publication || !activePage) return;
    const ts = new Date().toISOString();
    const newPg: EditorialPage = {
      id: makeClientId('pg'),
      publicationId: publication.id,
      name: `Page ${pages.length + 1}`,
      order: pages.length,
      isCover: false,
      width: activePage.width,
      height: activePage.height,
      widthMm: activePage.widthMm,
      heightMm: activePage.heightMm,
      backgroundColor: '#F6F3ED',
      grid: { ...(activeDS?.defaultGrid ?? DEFAULT_GRID) },
      guides: [],
      createdAt: ts,
      updatedAt: ts,
    };
