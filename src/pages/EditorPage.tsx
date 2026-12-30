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
    commitDoc([...pages, newPg], elements, true);
    setActivePageId(newPg.id);
    setSelectedIds([]);
  };

  const handleDuplicatePage = (pageId: string) => {
    const src = pages.find((p) => p.id === pageId);
    if (!src || !publication) return;
    const ts = new Date().toISOString();
    const newId = makeClientId('pg');
    const newPg: EditorialPage = {
      ...src,
      id: newId,
      name: `${src.name} Copy`,
      order: src.order + 1,
      createdAt: ts,
      updatedAt: ts,
    };
    const clonedEls = elements
      .filter((e) => e.pageId === pageId)
      .map((e) => ({ ...e, id: makeClientId('el'), pageId: newId, createdAt: ts, updatedAt: ts }));
    const idx = pages.findIndex((p) => p.id === pageId);
    const nextPages = [...pages.slice(0, idx + 1), newPg, ...pages.slice(idx + 1)].map((p, i) => ({
      ...p,
      order: i,
    }));
    commitDoc(nextPages, [...elements, ...clonedEls], true);
    setActivePageId(newId);
  };

  const handleDeletePage = (pageId: string) => {
    if (pages.length <= 1) return;
    const nextPages = pages.filter((p) => p.id !== pageId).map((p, i) => ({ ...p, order: i }));
    const nextEls = elements.filter((e) => e.pageId !== pageId);
    commitDoc(nextPages, nextEls, true);
    if (activePageId === pageId) setActivePageId(nextPages[0]?.id ?? '');
    setSelectedIds([]);
  };

  const handleMovePage = (pageId: string, dir: -1 | 1) => {
    const idx = pages.findIndex((p) => p.id === pageId);
    const target = idx + dir;
    if (idx === -1 || target < 0 || target >= pages.length) return;
    const arr = [...pages];
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    const nextPages = arr.map((p, i) => ({ ...p, order: i }));
    commitDoc(nextPages, elements, true);
  };

  // Selection & Grouping
  const handleDuplicateSelected = useCallback(() => {
    if (selectedElements.length === 0) return;
    const ts = new Date().toISOString();
    let z = maxZ + 1;
    const clones = selectedElements.map((el) => ({
      ...el,
      id: makeClientId('el'),
      x: el.x + 16,
      y: el.y + 16,
      zIndex: z++,
      name: `${el.name} Copy`,
      groupId: null,
      createdAt: ts,
      updatedAt: ts,
    }));
    commitDoc(pages, [...elements, ...clones], true);
    setSelectedIds(clones.map((c) => c.id));
  }, [selectedElements, maxZ, pages, elements, commitDoc]);

  const handleDeleteSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const idSet = new Set(selectedIds);
    commitDoc(
      pages,
      elements.filter((e) => !idSet.has(e.id)),
      true
    );
    setSelectedIds([]);
    setEditingId(null);
  }, [selectedIds, pages, elements, commitDoc]);

  const handleGroup = () => {
    if (selectedIds.length < 2) return;
    const gid = makeClientId('grp');
    updateElements(selectedIds, () => ({ groupId: gid }));
  };

  const handleUngroup = () => {
    updateElements(selectedIds, () => ({ groupId: null }));
  };

  const handleAlign = (mode: 'left' | 'center-h' | 'right' | 'top' | 'center-v' | 'bottom') => {
    if (!activePage || selectedElements.length === 0) return;
    const refBox =
      selectedElements.length === 1
        ? {
            minX: activePage.grid.marginLeft,
            maxX: activePage.width - activePage.grid.marginRight,
            minY: activePage.grid.marginTop,
            maxY: activePage.height - activePage.grid.marginBottom,
          }
        : {
            minX: Math.min(...selectedElements.map((e) => e.x)),
            maxX: Math.max(...selectedElements.map((e) => e.x + e.width)),
            minY: Math.min(...selectedElements.map((e) => e.y)),
            maxY: Math.max(...selectedElements.map((e) => e.y + e.height)),
          };

    updateElements(
      selectedElements.map((e) => e.id),
      (el) => {
        switch (mode) {
          case 'left':
            return { x: refBox.minX };
          case 'center-h':
            return { x: refBox.minX + (refBox.maxX - refBox.minX - el.width) / 2 };
          case 'right':
            return { x: refBox.maxX - el.width };
          case 'top':
            return { y: refBox.minY };
          case 'center-v':
            return { y: refBox.minY + (refBox.maxY - refBox.minY - el.height) / 2 };
          case 'bottom':
            return { y: refBox.maxY - el.height };
        }
      }
    );
  };

  const handleDistribute = (axis: 'horizontal' | 'vertical') => {
    if (selectedElements.length < 3) return;
    const sorted = [...selectedElements].sort((a, b) => (axis === 'horizontal' ? a.x - b.x : a.y - b.y));
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    if (axis === 'horizontal') {
      const span = last.x + last.width - first.x;
      const totalW = sorted.reduce((s, e) => s + e.width, 0);
      const gap = (span - totalW) / (sorted.length - 1);
      let curX = first.x;
      const map = new Map<string, number>();
      sorted.forEach((e) => {
        map.set(e.id, curX);
        curX += e.width + gap;
      });
      updateElements(
        sorted.map((e) => e.id),
        (el) => ({ x: map.get(el.id) ?? el.x })
      );
    } else {
      const span = last.y + last.height - first.y;
      const totalH = sorted.reduce((s, e) => s + e.height, 0);
      const gap = (span - totalH) / (sorted.length - 1);
      let curY = first.y;
      const map = new Map<string, number>();
      sorted.forEach((e) => {
        map.set(e.id, curY);
        curY += e.height + gap;
      });
      updateElements(
        sorted.map((e) => e.id),
        (el) => ({ y: map.get(el.id) ?? el.y })
      );
    }
  };

  const handleLayerOrder = (dir: 'front' | 'forward' | 'backward' | 'back') => {
    if (selectedIds.length === 0) return;
    const id = selectedIds[0];
    const sorted = [...activePageElements].sort((a, b) => a.zIndex - b.zIndex);
    const idx = sorted.findIndex((e) => e.id === id);
    if (idx === -1) return;
    const item = sorted.splice(idx, 1)[0];
    if (dir === 'front') sorted.push(item);
    else if (dir === 'back') sorted.unshift(item);
    else if (dir === 'forward') sorted.splice(Math.min(sorted.length, idx + 1), 0, item);
    else sorted.splice(Math.max(0, idx - 1), 0, item);

    const zMap = new Map<string, number>();
    sorted.forEach((e, i) => zMap.set(e.id, i + 1));
    commitDoc(
      pages,
      elements.map((el) => (zMap.has(el.id) ? { ...el, zIndex: zMap.get(el.id)! } : el)),
      true
    );
  };

  const handleReorderSingleLayer = (id: string, dir: 'up' | 'down') => {
    const sorted = [...activePageElements].sort((a, b) => a.zIndex - b.zIndex);
    const idx = sorted.findIndex((e) => e.id === id);
    if (idx === -1) return;
    const nextIdx = dir === 'up' ? Math.min(sorted.length - 1, idx + 1) : Math.max(0, idx - 1);
    if (nextIdx === idx) return;
    [sorted[idx], sorted[nextIdx]] = [sorted[nextIdx], sorted[idx]];
    const zMap = new Map<string, number>();
    sorted.forEach((e, i) => zMap.set(e.id, i + 1));
    commitDoc(
      pages,
      elements.map((el) => (zMap.has(el.id) ? { ...el, zIndex: zMap.get(el.id)! } : el)),
      true
    );
  };

  // Compute snap targets for dragging
  const getSnapTargets = useCallback(
    (excludeIds: Set<string>) => {
      const xs: number[] = [];
      const ys: number[] = [];
      if (!activePage) return { xs, ys };
      const g = activePage.grid;
      xs.push(0, activePage.width / 2, activePage.width, g.marginLeft, activePage.width - g.marginRight);
      ys.push(0, activePage.height / 2, activePage.height, g.marginTop, activePage.height - g.marginBottom);

      if (g.columns > 1) {
        const innerW = activePage.width - g.marginLeft - g.marginRight;
        const colW = (innerW - g.gutterX * (g.columns - 1)) / g.columns;
        for (let i = 0; i < g.columns; i++) {
          const left = g.marginLeft + i * (colW + g.gutterX);
          xs.push(left, left + colW);
        }
      }

      activePage.guides.forEach((gd) => {
        if (gd.orientation === 'vertical') xs.push(gd.position);
        else ys.push(gd.position);
      });

      activePageElements.forEach((el) => {
        if (excludeIds.has(el.id) || el.hidden) return;
        xs.push(el.x, el.x + el.width / 2, el.x + el.width);
        ys.push(el.y, el.y + el.height / 2, el.y + el.height);
      });

      return { xs, ys };
    },
    [activePage, activePageElements]
  );

  // Pointer Move / Up handlers for drag, resize, rotate, pan, marquee
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st) return;

      const dx = (e.clientX - st.startClientX) / zoom;
      const dy = (e.clientY - st.startClientY) / zoom;

      if (st.kind === 'pan' && st.originPan) {
        setPan({
          x: st.originPan.x + (e.clientX - st.startClientX),
          y: st.originPan.y + (e.clientY - st.startClientY),
        });
        return;
      }

      if (st.kind === 'marquee' && st.marqueeStart && pageNodeRef.current) {
        const rect = pageNodeRef.current.getBoundingClientRect();
        setMarquee({
          startX: st.marqueeStart.x,
          startY: st.marqueeStart.y,
          curX: (e.clientX - rect.left) / zoom,
          curY: (e.clientY - rect.top) / zoom,
        });
        return;
      }

      if (st.kind === 'move' && st.initialEls) {
        const movingIds = Object.keys(st.initialEls);
        const exclude = new Set(movingIds);
        const guides: SnapGuide[] = [];
        let snapDx = dx;
        let snapDy = dy;

        if (e.shiftKey) {
          if (Math.abs(dx) > Math.abs(dy)) snapDy = 0;
          else snapDx = 0;
        }

        if (snapEnabled && movingIds.length > 0) {
          const threshold = preferences.snapThreshold || 6;
          const targets = getSnapTargets(exclude);
          const lead = st.initialEls[movingIds[0]];
          if (lead) {
            const tryX = [
              { offset: 0, val: lead.x + dx },
              { offset: lead.width / 2, val: lead.x + dx + lead.width / 2 },
              { offset: lead.width, val: lead.x + dx + lead.width },
            ];
            for (const c of tryX) {
              const hit = targets.xs.find((t) => Math.abs(t - c.val) <= threshold);
              if (hit !== undefined) {
                snapDx = hit - c.offset - lead.x;
                guides.push({ orientation: 'vertical', position: hit });
                break;
              }
            }
            const tryY = [
              { offset: 0, val: lead.y + dy },
              { offset: lead.height / 2, val: lead.y + dy + lead.height / 2 },
              { offset: lead.height, val: lead.y + dy + lead.height },
            ];
            for (const c of tryY) {
              const hit = targets.ys.find((t) => Math.abs(t - c.val) <= threshold);
              if (hit !== undefined) {
                snapDy = hit - c.offset - lead.y;
                guides.push({ orientation: 'horizontal', position: hit });
                break;
              }
            }
          }
        }

        setSnapGuides(guides);
        setElements((prev) =>
          prev.map((el) => {
            const init = st.initialEls?.[el.id];
            if (!init) return el;
            return { ...el, x: init.x + snapDx, y: init.y + snapDy };
          })
        );
        return;
      }

      if (st.kind === 'resize' && st.initialEls && st.handle) {
        const ids = Object.keys(st.initialEls);
        const h = st.handle;
        setElements((prev) =>
          prev.map((el) => {
            if (!ids.includes(el.id)) return el;
            const init = st.initialEls![el.id];
            let { x, y, width, height } = init;
            if (h.includes('e')) width = Math.max(12, init.width + dx);
            if (h.includes('s')) height = Math.max(4, init.height + dy);
            if (h.includes('w')) {
              const nw = Math.max(12, init.width - dx);
              x = init.x + (init.width - nw);
              width = nw;
            }
            if (h.includes('n')) {
              const nh = Math.max(4, init.height - dy);
              y = init.y + (init.height - nh);
              height = nh;
            }
            return { ...el, x, y, width, height };
          })
        );
        return;
      }

      if (st.kind === 'rotate' && st.initialEls && st.centerX !== undefined && st.centerY !== undefined) {
        const angle = (Math.atan2(e.clientY - st.centerY, e.clientX - st.centerX) * 180) / Math.PI + 90;
        const snapped = e.shiftKey ? Math.round(angle / 15) * 15 : Math.round(angle);
        const ids = Object.keys(st.initialEls);
        setElements((prev) => prev.map((el) => (ids.includes(el.id) ? { ...el, rotation: snapped } : el)));
      }
    };

    const onUp = () => {
      const st = dragStateRef.current;
      if (!st) return;
      dragStateRef.current = null;
      setSnapGuides([]);

      if (st.kind === 'marquee' && marquee) {
        const minX = Math.min(marquee.startX, marquee.curX);
        const maxX = Math.max(marquee.startX, marquee.curX);
        const minY = Math.min(marquee.startY, marquee.curY);
        const maxY = Math.max(marquee.startY, marquee.curY);
        if (maxX - minX > 4 || maxY - minY > 4) {
          const hit = activePageElements
            .filter(
              (el) =>
                !el.hidden &&
                el.x + el.width >= minX &&
                el.x <= maxX &&
                el.y + el.height >= minY &&
                el.y <= maxY
            )
            .map((el) => el.id);
          setSelectedIds(hit);
        }
        setMarquee(null);
        return;
      }

      if (st.kind === 'move' || st.kind === 'resize' || st.kind === 'rotate') {
        setElements((latest) => {
          pushHistory(pages, latest);
          setSaveState('dirty');
          return latest;
        });
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [zoom, snapEnabled, preferences.snapThreshold, getSnapTargets, marquee, activePageElements, pages, pushHistory]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (editingId && e.key === 'Escape') {
        setEditingId(null);
        return;
      }
      if (inInput || editingId) return;

      const mod = e.metaKey || e.ctrlKey;

      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void saveNow();
        return;
      }
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if ((mod && e.key.toLowerCase() === 'z' && e.shiftKey) || (mod && e.key.toLowerCase() === 'y')) {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicateSelected();
        return;
      }
      if (mod && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setSelectedIds(activePageElements.filter((el) => !el.hidden && !el.locked).map((el) => el.id));
        return;
      }
      if (mod && e.key.toLowerCase() === 'c') {
        if (selectedElements.length > 0) setClipboard(selectedElements);
        return;
      }
      if (mod && e.key.toLowerCase() === 'v') {
        if (clipboard.length > 0 && activePage && publication) {
          const ts = new Date().toISOString();
          let z = maxZ + 1;
          const pasted = clipboard.map((el) => ({
            ...el,
            id: makeClientId('el'),
            pageId: activePage.id,
            publicationId: publication.id,
            x: el.x + 20,
            y: el.y + 20,
            zIndex: z++,
            groupId: null,
            createdAt: ts,
            updatedAt: ts,
          }));
          commitDoc(pages, [...elements, ...pasted], true);
          setSelectedIds(pasted.map((p) => p.id));
        }
        return;
      }
      if (mod && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        if (e.shiftKey) handleUngroup();
        else handleGroup();
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteSelected();
        return;
      }
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && selectedIds.length > 0) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        updateElements(selectedIds, (el) => ({ x: el.x + dx, y: el.y + dy }));
        return;
      }

      if (e.key === '?') setShowShortcuts((s) => !s);
      if (e.key === 'v' || e.key === 'V') setTool('select');
      if (e.key === 'h' || e.key === 'H') setTool('hand');
      if (e.key === 't' || e.key === 'T') setTool('text');
      if (e.key === 'r' || e.key === 'R') setTool('rect');
      if (e.key === 'o' || e.key === 'O') setTool('ellipse');
      if (e.key === 'l' || e.key === 'L') setTool('line');
      if (e.key === 'f' || e.key === 'F') setTool('frame');
      if (e.key === 'Escape') {
        setSelectedIds([]);
        setTool('select');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Canvas Click / Drag start
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 1 || tool === 'hand') {
      dragStateRef.current = {
        kind: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        originPan: { ...pan },
      };
      return;
    }

    if (!activePage || !pageNodeRef.current) return;
    const rect = pageNodeRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / zoom;
    const py = (e.clientY - rect.top) / zoom;

    if (tool !== 'select') {
      if (tool === 'heading') insertPreset('headline');
      else if (tool === 'text') insertPreset('body');
      else if (tool === 'quote') insertPreset('quote');
      else if (tool === 'rect') {
        insertElement({
          type: 'shape',
          name: 'Rectangle',
          x: px,
          y: py,
          width: 160,
          height: 110,
          rotation: 0,
          locked: false,
          hidden: false,
          groupId: null,
          content: '',
          style: { shapeKind: 'rect', backgroundColor: '#D6533D' },
        });
      } else if (tool === 'ellipse') {
        insertElement({
          type: 'shape',
          name: 'Circle',
          x: px,
          y: py,
          width: 120,
          height: 120,
          rotation: 0,
          locked: false,
          hidden: false,
          groupId: null,
          content: '',
          style: { shapeKind: 'ellipse', backgroundColor: '#D6533D' },
        });
      } else if (tool === 'line') insertPreset('rule-h');
      else if (tool === 'frame') insertPreset('frame');
      else if (tool === 'image') {
        insertElement({
          type: 'image',
          name: 'Image Frame',
          x: px,
          y: py,
          width: 220,
          height: 160,
          rotation: 0,
          locked: false,
          hidden: false,
          groupId: null,
          content: '',
          assetUrl: assets[0]?.url,
          assetAlt: assets[0]?.alt || 'Editorial image',
          style: { objectFit: 'cover' },
        });
      }
      return;
    }

    // Marquee selection
    setSelectedIds([]);
    setEditingId(null);
    dragStateRef.current = {
      kind: 'marquee',
      startClientX: e.clientX,
      startClientY: e.clientY,
      marqueeStart: { x: px, y: py },
    };
  };

  const handleElementPointerDown = (e: React.PointerEvent, el: EditorialElement) => {
    e.stopPropagation();
    if (tool === 'hand') return;
    if (editingId === el.id) return;
    setEditingId(null);

    // Expand group selection if grouped
    const groupMembers = el.groupId
      ? activePageElements.filter((x) => x.groupId === el.groupId).map((x) => x.id)
      : [el.id];

    let nextSelected: string[];
    if (e.shiftKey) {
      const set = new Set(selectedIds);
      const alreadyAll = groupMembers.every((id) => set.has(id));
      if (alreadyAll) groupMembers.forEach((id) => set.delete(id));
      else groupMembers.forEach((id) => set.add(id));
      nextSelected = Array.from(set);
    } else if (selectedIds.includes(el.id)) {
      nextSelected = selectedIds;
    } else {
      nextSelected = groupMembers;
    }
    setSelectedIds(nextSelected);

    if (el.locked) return;

    const initialEls: Record<string, { x: number; y: number; width: number; height: number; rotation: number }> = {};
    activePageElements
      .filter((x) => nextSelected.includes(x.id) && !x.locked)
      .forEach((x) => {
        initialEls[x.id] = { x: x.x, y: x.y, width: x.width, height: x.height, rotation: x.rotation };
      });

    dragStateRef.current = {
      kind: 'move',
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialEls,
    };
  };

  const startResize = (e: React.PointerEvent, el: EditorialElement, handle: string) => {
    e.stopPropagation();
    if (el.locked) return;
    dragStateRef.current = {
      kind: 'resize',
      startClientX: e.clientX,
      startClientY: e.clientY,
      handle,
      initialEls: {
        [el.id]: { x: el.x, y: el.y, width: el.width, height: el.height, rotation: el.rotation },
      },
    };
  };

  const startRotate = (e: React.PointerEvent, el: EditorialElement) => {
    e.stopPropagation();
    if (el.locked || !pageNodeRef.current) return;
    const rect = pageNodeRef.current.getBoundingClientRect();
    dragStateRef.current = {
      kind: 'rotate',
      startClientX: e.clientX,
      startClientY: e.clientY,
      centerX: rect.left + (el.x + el.width / 2) * zoom,
      centerY: rect.top + (el.y + el.height / 2) * zoom,
      initialEls: {
        [el.id]: { x: el.x, y: el.y, width: el.width, height: el.height, rotation: el.rotation },
      },
    };
  };

  const handleRulerClick = (orientation: 'horizontal' | 'vertical', e: React.MouseEvent<HTMLDivElement>) => {
    if (!activePage || !pageNodeRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = Math.round(
      orientation === 'vertical'
        ? (e.clientX - rect.left) / zoom
        : (e.clientY - rect.top) / zoom
    );
    updatePage({
      guides: [...activePage.guides, { id: makeClientId('gd'), orientation, position: pos }],
    });
    onNotify('info', `Added ${orientation} guide at ${pos}px. Click Clear guides in Page settings to remove.`);
  };

  const handleApplyTemplatePage = (tpl: PublicationTemplate, mode: 'replace' | 'append') => {
    if (!publication || !activePage) return;
    const seed = tpl.pages[0];
    if (!seed) return;
    const ts = new Date().toISOString();

    if (mode === 'replace') {
      const nextPages = pages.map((pg) =>
        pg.id === activePage.id
          ? {
              ...pg,
              width: seed.width,
              height: seed.height,
              widthMm: seed.widthMm,
              heightMm: seed.heightMm,
              backgroundColor: seed.backgroundColor,
              grid: { ...seed.grid },
              updatedAt: ts,
            }
          : pg
      );
      const otherEls = elements.filter((el) => el.pageId !== activePage.id);
      const seededEls: EditorialElement[] = seed.elements.map((elSeed) => ({
        ...elSeed,
        id: makeClientId('el'),
        pageId: activePage.id,
        publicationId: publication.id,
        style: { ...elSeed.style },
        createdAt: ts,
        updatedAt: ts,
      }));
      commitDoc(nextPages, [...otherEls, ...seededEls], true);
      setSelectedIds([]);
      onNotify('success', `Applied "${tpl.name}" layout to current page.`);
    } else {
      const newPgId = makeClientId('pg');
      const newPg: EditorialPage = {
        id: newPgId,
        publicationId: publication.id,
        name: tpl.name,
        order: pages.length,
        isCover: seed.isCover,
        width: seed.width,
        height: seed.height,
        widthMm: seed.widthMm,
        heightMm: seed.heightMm,
        backgroundColor: seed.backgroundColor,
        grid: { ...seed.grid },
        guides: [],
        createdAt: ts,
        updatedAt: ts,
      };
      const seededEls: EditorialElement[] = seed.elements.map((elSeed) => ({
        ...elSeed,
        id: makeClientId('el'),
        pageId: newPgId,
        publicationId: publication.id,
        style: { ...elSeed.style },
        createdAt: ts,
        updatedAt: ts,
      }));
      commitDoc([...pages, newPg], [...elements, ...seededEls], true);
      setActivePageId(newPgId);
      setSelectedIds([]);
      onNotify('success', `Appended "${tpl.name}" as page ${pages.length + 1}.`);
    }
  };

  if (loading) {
    return (
      <div className="h-screen flex flex-col bg-[var(--surface-canvas)] p-6 gap-4">
        <div className="h-12 w-full rounded-lg skeleton-block" />
        <div className="flex-1 grid grid-cols-12 gap-4">
          <div className="col-span-2 rounded-lg skeleton-block" />
          <div className="col-span-8 rounded-lg skeleton-block" />
          <div className="col-span-2 rounded-lg skeleton-block" />
        </div>
      </div>
    );
  }

  if (loadError || !publication || !activePage) {
    return (
      <div className="h-screen flex items-center justify-center bg-[var(--surface-canvas)] p-6">
        <div className="max-w-md w-full rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-8 text-center space-y-4">
          <h1 className="heading-5 text-[var(--text-primary)]">Could not open publication</h1>
          <p className="body-6 text-[var(--text-secondary)]">{loadError || 'This edition may have been removed.'}</p>
          <button type="button" onClick={onBackDashboard} className="btn-editorial-primary button-sm cursor-pointer">
            Return to dashboard
          </button>
        </div>
      </div>
    );
  }

  const singleSelected = selectedElements.length === 1 ? selectedElements[0] : null;
  const pageIndex = pages.findIndex((p) => p.id === activePage.id);

  // Build grid column positions
  const g = activePage.grid;
  const innerW = Math.max(0, activePage.width - g.marginLeft - g.marginRight);
  const colW = g.columns > 0 ? (innerW - g.gutterX * Math.max(0, g.columns - 1)) / g.columns : innerW;

  const innerH = Math.max(0, activePage.height - g.marginTop - g.marginBottom);
  const rowH = g.rows > 0 ? (innerH - g.gutterY * Math.max(0, g.rows - 1)) / g.rows : innerH;

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[var(--surface-desk)] text-[var(--text-primary)]">
      {/* Top Toolbar */}
      <header className="h-14 shrink-0 px-3 bg-[var(--surface-primary)] border-b border-[var(--border-primary)] flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (saveState === 'dirty') void saveNow();
              onBackDashboard();
            }}
            className="btn-editorial-ghost button-xsm inline-flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft size={15} />
            Desk
          </button>
          <div className="h-5 w-[1px] bg-[var(--border-primary)]" />
          <input
            type="text"
            value={publication.title}
            onChange={(e) => {
              setPublication({ ...publication, title: e.target.value });
              setSaveState('dirty');
            }}
            aria-label="Publication title"
            className="title-4 bg-transparent text-[var(--text-primary)] px-2 py-1 rounded hover:bg-[var(--surface-primary-hover)] focus:bg-[var(--surface-secondary)] focus:outline-none w-36 sm:w-44 truncate"
          />
          <span className="hidden xl:inline caption-5 text-[var(--text-muted)] whitespace-nowrap">
            {saveState === 'saving'
              ? 'Saving...'
              : saveState === 'dirty'
              ? 'Unsaved changes'
              : saveState === 'error'
              ? 'Save failed'
              : lastSavedAt
              ? 'Saved'
              : ''}
          </span>
        </div>

        {/* Tool Strip */}
        <div className="flex items-center gap-0.5 bg-[var(--surface-secondary)] border border-[var(--border-primary)] rounded-lg p-0.5 shrink-0">
          {(
            [
              ['select', Selection, 'Select (V)'],
              ['hand', Hand, 'Pan (H)'],
              ['heading', TextH, 'Headline'],
              ['text', TextT, 'Text (T)'],
              ['quote', Quotes, 'Pull Quote'],
              ['image', ImageIcon, 'Image'],
              ['rect', Rectangle, 'Rectangle (R)'],
              ['ellipse', Circle, 'Circle (O)'],
              ['line', Minus, 'Line (L)'],
              ['frame', FrameCorners, 'Frame (F)'],
            ] as const
          ).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTool(id)}
              title={label}
              aria-label={label}
              className={`w-8 h-8 rounded flex items-center justify-center transition-colors cursor-pointer ${
                tool === id
                  ? 'bg-[var(--surface-inverted)] text-[var(--text-inverted)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon size={16} />
            </button>
          ))}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={historyIndex <= 0}
            onClick={handleUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="w-8 h-8 rounded flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] disabled:opacity-35 cursor-pointer"
          >
            <ArrowCounterClockwise size={16} />
          </button>
          <button
            type="button"
            disabled={historyIndex >= history.length - 1}
            onClick={handleRedo}
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
            className="w-8 h-8 rounded flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] disabled:opacity-35 cursor-pointer"
          >
            <ArrowClockwise size={16} />
          </button>

          <div className="h-5 w-[1px] bg-[var(--border-primary)] mx-0.5" />

          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            title="Toggle grid overlay"
            className={`w-8 h-8 rounded flex items-center justify-center cursor-pointer ${
              showGrid ? 'bg-[var(--surface-accent-subtle)] text-[var(--text-accent)]' : 'text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)]'
            }`}
          >
            <GridFour size={16} />
          </button>
          <button
            type="button"
            onClick={() => setShowRulers((v) => !v)}
            title="Toggle rulers"
            className={`w-8 h-8 rounded flex items-center justify-center cursor-pointer ${
              showRulers ? 'bg-[var(--surface-accent-subtle)] text-[var(--text-accent)]' : 'text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)]'
            }`}
          >
            <Ruler size={16} />
          </button>
          <button
            type="button"
            onClick={() => setSnapEnabled((v) => !v)}
            title="Toggle snapping"
            className={`w-8 h-8 rounded flex items-center justify-center cursor-pointer ${
              snapEnabled ? 'bg-[var(--surface-accent-subtle)] text-[var(--text-accent)]' : 'text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)]'
            }`}
          >
            <Magnet size={16} />
          </button>

          <div className="flex items-center border border-[var(--border-primary)] rounded-md bg-[var(--surface-secondary)] px-1 ml-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.25, Number((z - 0.1).toFixed(2))))}
              aria-label="Zoom out"
              className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Minus size={12} />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(0.8);
                setPan({ x: 0, y: 0 });
              }}
              title="Reset zoom and pan"
              className="font-mono-num text-[11px] w-10 text-center text-[var(--text-primary)] cursor-pointer"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.1).toFixed(2))))}
              aria-label="Zoom in"
              className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Plus size={12} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowShortcuts(true)}
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
            className="hidden sm:flex w-8 h-8 rounded items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] cursor-pointer"
          >
            <Keyboard size={16} />
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            title="Toggle Paper / Darkroom mode"
            aria-label="Toggle theme"
            className="hidden sm:flex w-8 h-8 rounded items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] cursor-pointer"
          >
            {preferences.theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>

          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="btn-editorial-secondary button-xsm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Eye size={14} />
            Preview
          </button>
          <button
            type="button"
            onClick={() => {
              void saveNow();
              setShowExport(true);
            }}
            className="btn-editorial-primary button-xsm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <DownloadSimple size={14} weight="bold" />
            Export
          </button>
        </div>
      </header>

      {/* Recovery Banner */}
      {recoveryDraft && (
        <div className="px-4 py-2 bg-[var(--surface-warning-subtle)] border-b border-[var(--text-warning)] flex flex-wrap items-center justify-between gap-2 caption-4 text-[var(--text-warning)]">
          <span>
            A newer local recovery draft from {new Date(recoveryDraft.savedAt).toLocaleTimeString()} was found.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                commitDoc(recoveryDraft.pages, recoveryDraft.elements, true);
                setRecoveryDraft(null);
                onNotify('success', 'Recovered unsaved draft changes.');
              }}
              className="px-2.5 py-1 rounded bg-[#24231F] text-[#F2EFE8] button-xsm cursor-pointer"
            >
              Restore draft
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem(draftKey(publication.id));
                } catch {
                  // ignore
                }
                setRecoveryDraft(null);
              }}
              className="underline cursor-pointer"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {/* Main 3-Pane Studio Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Left Sidebar */}
        {leftOpen && (
          <aside className="w-[248px] shrink-0 h-full overflow-hidden hidden md:block">
            <LeftSidebar
              tab={leftTab}
              onChangeTab={setLeftTab}
              pages={pages}
              activePageId={activePage.id}
              elements={elements}
              selectedIds={selectedIds}
              assets={assets}
              templates={templates}
              onSelectPage={(id) => {
                setActivePageId(id);
                setSelectedIds([]);
                setEditingId(null);
              }}
              onAddPage={handleAddPage}
              onDuplicatePage={handleDuplicatePage}
              onDeletePage={handleDeletePage}
              onMovePage={handleMovePage}
              onSelectLayer={(id, additive) => {
                if (additive) {
                  setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
                } else {
                  setSelectedIds([id]);
                }
              }}
              onToggleLock={(id) => updateElements([id], (c) => ({ locked: !c.locked }))}
              onToggleHidden={(id) => updateElements([id], (c) => ({ hidden: !c.hidden }))}
              onReorderLayer={handleReorderSingleLayer}
              onDeleteLayer={(id) => {
                commitDoc(pages, elements.filter((e) => e.id !== id), true);
                setSelectedIds((prev) => prev.filter((x) => x !== id));
              }}
              onUploadAsset={async (file) => {
                try {
                  const res = await api.uploadAsset(file);
                  setAssets((prev) => [res.asset, ...prev]);
                  onNotify('success', `Uploaded "${res.asset.name}".`);
                } catch (err) {
                  onNotify('error', err instanceof ApiError ? err.message : 'Upload failed.');
                }
              }}
              onInsertAsset={(asset) => {
                insertElement({
                  type: 'image',
                  name: asset.name,
                  x: activePage.grid.marginLeft,
                  y: activePage.grid.marginTop + 40,
                  width: Math.min(280, activePage.width - 80),
                  height: 210,
                  rotation: 0,
                  locked: false,
                  hidden: false,
                  groupId: null,
                  content: '',
                  assetUrl: asset.url,
                  assetAlt: asset.alt,
                  style: { objectFit: 'cover', cropZoom: 1, cropX: 50, cropY: 50, maskKind: 'none' },
                });
              }}
              onDeleteAsset={async (id) => {
                try {
                  await api.deleteAsset(id);
                  setAssets((prev) => prev.filter((a) => a.id !== id));
                  onNotify('success', 'Asset removed.');
                } catch (err) {
                  onNotify('error', err instanceof ApiError ? err.message : 'Could not delete asset.');
                }
              }}
              onInsertPreset={insertPreset}
              onApplyTemplatePage={handleApplyTemplatePage}
            />
          </aside>
        )}

        {/* Central Canvas Desk */}
        <section
          className={`flex-1 overflow-auto canvas-desk-surface relative flex items-center justify-center p-12 ${
            tool === 'hand' ? 'cursor-grab active:cursor-grabbing' : tool === 'select' ? 'cursor-default' : 'cursor-crosshair'
          }`}
          onPointerDown={handleCanvasPointerDown}
          onWheel={(e) => {
            if (e.ctrlKey || e.metaKey) {
              e.preventDefault();
              setZoom((z) => Math.min(2.2, Math.max(0.25, Number((z - e.deltaY * 0.001).toFixed(2)))));
            }
          }}
          onPointerMove={(e) => {
            if (!pageNodeRef.current) return;
            const rect = pageNodeRef.current.getBoundingClientRect();
            setCursorPos({
              x: Math.round((e.clientX - rect.left) / zoom),
              y: Math.round((e.clientY - rect.top) / zoom),
            });
          }}
        >
          {/* Floating Canvas + Rulers Wrapper */}
          <div
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px)`,
              position: 'relative',
            }}
          >
            {/* Horizontal Ruler */}
            {showRulers && (
              <div
                onClick={(e) => handleRulerClick('vertical', e)}
                title="Click ruler to drop a vertical guide"
                style={{
                  width: `${activePage.width * zoom}px`,
                  height: '20px',
                  marginLeft: '20px',
                }}
                className="bg-[var(--surface-primary)] border border-[var(--border-primary)] border-b-0 flex items-end relative select-none cursor-crosshair overflow-hidden"
              >
                {Array.from({ length: Math.ceil(activePage.width / 50) + 1 }).map((_, idx) => {
                  const val = idx * 50;
                  return (
                    <div
                      key={val}
                      style={{ left: `${val * zoom}px` }}
                      className="absolute bottom-0 h-3 border-l border-[var(--border-primary)] pl-1 text-[9px] font-mono-num text-[var(--text-muted)]"
                    >
                      {val}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex">
              {/* Vertical Ruler */}
              {showRulers && (
                <div
                  onClick={(e) => handleRulerClick('horizontal', e)}
                  title="Click ruler to drop a horizontal guide"
                  style={{
                    width: '20px',
                    height: `${activePage.height * zoom}px`,
                  }}
                  className="bg-[var(--surface-primary)] border border-[var(--border-primary)] border-r-0 relative select-none cursor-crosshair overflow-hidden shrink-0"
                >
                  {Array.from({ length: Math.ceil(activePage.height / 50) + 1 }).map((_, idx) => {
                    const val = idx * 50;
                    return (
                      <div
                        key={val}
                        style={{ top: `${val * zoom}px` }}
                        className="absolute right-0 w-3 border-t border-[var(--border-primary)] text-[8px] font-mono-num text-[var(--text-muted)] pt-0.5 leading-none"
                      >
                        {val}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* The Live Editable Page Canvas */}
              <div
                style={{
                  width: `${activePage.width * zoom}px`,
                  height: `${activePage.height * zoom}px`,
                  position: 'relative',
                  boxShadow: '0 20px 50px rgba(0, 0, 0, 0.16)',
                }}
              >
                <div
                  ref={pageNodeRef}
                  style={{
                    width: `${activePage.width}px`,
                    height: `${activePage.height}px`,
                    backgroundColor: activePage.backgroundColor,
                    transform: `scale(${zoom})`,
                    transformOrigin: 'top left',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  {/* Editable Elements */}
                  {activePageElements
                    .filter((el) => !el.hidden)
                    .map((el) => {
                      const isSelected = selectedIds.includes(el.id);
                      const isEditing = editingId === el.id;
                      const isText = ['text', 'heading', 'quote', 'caption', 'folio'].includes(el.type);

                      return (
                        <div
                          key={el.id}
                          onPointerDown={(e) => handleElementPointerDown(e, el)}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            if (isText && !el.locked) {
                              setSelectedIds([el.id]);
                              setEditingId(el.id);
                            }
                          }}
                          style={{
                            position: 'absolute',
                            left: `${el.x}px`,
                            top: `${el.y}px`,
                            width: `${el.width}px`,
                            height: `${el.height}px`,
                            transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                            zIndex: el.zIndex,
                            cursor: el.locked ? 'not-allowed' : isEditing ? 'text' : 'move',
                            outline: isSelected ? `${1.5 / zoom}px solid #D6533D` : undefined,
                          }}
                        >
                          {isEditing ? (
                            <textarea
                              autoFocus
                              value={el.content}
                              onChange={(e) => {
                                const val = e.target.value;
                                setElements((prev) =>
                                  prev.map((x) => (x.id === el.id ? { ...x, content: val } : x))
                                );
                              }}
                              onBlur={() => {
                                setEditingId(null);
                                pushHistory(pages, elements);
                                setSaveState('dirty');
                              }}
                              onPointerDown={(e) => e.stopPropagation()}
                              className="w-full h-full bg-transparent resize-none outline-none p-0 m-0"
                              style={{
                                fontFamily: el.style.fontFamily
                                  ? `'${el.style.fontFamily}', Manrope, sans-serif`
                                  : `'Manrope', sans-serif`,
                                fontSize: `${el.style.fontSize ?? 14}px`,
                                fontWeight: el.style.fontWeight ?? 400,
                                lineHeight: el.style.lineHeight ?? 1.4,
                                letterSpacing: el.style.letterSpacing !== undefined ? `${el.style.letterSpacing}em` : undefined,
                                textAlign: el.style.textAlign ?? 'left',
                                color: el.style.color ?? '#24231F',
                              }}
                            />
                          ) : (
                            <EditorialElementView element={el} />
                          )}

                          {/* 8 Resize Handles + Rotation Handle for single selected unlocked element */}
                          {isSelected && singleSelected?.id === el.id && !el.locked && !isEditing && (
                            <>
                              {(['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const).map((h) => {
                                const posStyle: React.CSSProperties = {
                                  width: `${10 / zoom}px`,
                                  height: `${10 / zoom}px`,
                                  marginLeft: `${-5 / zoom}px`,
                                  marginTop: `${-5 / zoom}px`,
                                  left: h.includes('w') ? '0%' : h.includes('e') ? '100%' : '50%',
                                  top: h.includes('n') ? '0%' : h.includes('s') ? '100%' : '50%',
                                  cursor: `${h}-resize`,
                                };
                                return (
                                  <div
                                    key={h}
                                    onPointerDown={(e) => startResize(e, el, h)}
                                    style={posStyle}
                                    className="absolute bg-white border border-[#D6533D] rounded-[2px] z-50"
                                  />
                                );
                              })}
                              <div
                                onPointerDown={(e) => startRotate(e, el)}
                                title="Drag to rotate (hold Shift for 15° steps)"
                                style={{
                                  left: '50%',
                                  top: `${-24 / zoom}px`,
                                  width: `${10 / zoom}px`,
                                  height: `${10 / zoom}px`,
                                  marginLeft: `${-5 / zoom}px`,
                                  marginTop: `${-5 / zoom}px`,
                                }}
                                className="absolute rounded-full bg-[#D6533D] border border-white cursor-grab z-50"
                              />
                            </>
                          )}
                        </div>
                      );
                    })}

                  {/* Grid Overlay */}
                  {showGrid && g.enabled && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[9000]">
                      {/* Margin Box */}
                      {g.showMargins && (
                        <div
                          style={{
                            position: 'absolute',
                            top: g.marginTop,
                            right: g.marginRight,
                            bottom: g.marginBottom,
                            left: g.marginLeft,
                            border: '1px dashed rgba(214, 83, 61, 0.45)',
                          }}
                        />
                      )}
                      {/* Columns */}
                      {Array.from({ length: g.columns }).map((_, i) => (
                        <div
                          key={`col-${i}`}
                          style={{
                            position: 'absolute',
                            top: g.marginTop,
                            bottom: g.marginBottom,
                            left: g.marginLeft + i * (colW + g.gutterX),
                            width: colW,
                            backgroundColor: 'rgba(214, 83, 61, 0.055)',
                          }}
                        />
                      ))}
                      {/* Rows */}
                      {g.rows > 1 &&
                        Array.from({ length: g.rows }).map((_, i) => (
                          <div
                            key={`row-${i}`}
                            style={{
                              position: 'absolute',
                              left: g.marginLeft,
                              right: g.marginRight,
                              top: g.marginTop + i * (rowH + g.gutterY),
                              height: rowH,
                              borderTop: '1px solid rgba(214, 83, 61, 0.14)',
                              borderBottom: '1px solid rgba(214, 83, 61, 0.14)',
                            }}
                          />
                        ))}
                      {/* Baseline Grid */}
                      {g.baselineEnabled &&
                        Array.from({ length: Math.ceil(activePage.height / g.baselineStep) }).map((_, i) => (
                          <div
                            key={`bl-${i}`}
                            style={{
                              position: 'absolute',
                              left: 0,
                              right: 0,
                              top: i * g.baselineStep,
                              borderTop: '1px solid rgba(36, 35, 31, 0.08)',
                            }}
                          />
                        ))}
                    </div>
                  )}

                  {/* Custom User Guides */}
                  {activePage.guides.map((gd) => (
                    <div
                      key={gd.id}
                      aria-hidden="true"
                      className="pointer-events-none absolute z-[9100]"
                      style={
                        gd.orientation === 'vertical'
                          ? { left: gd.position, top: 0, bottom: 0, borderLeft: '1px solid #1E74D1' }
                          : { top: gd.position, left: 0, right: 0, borderTop: '1px solid #1E74D1' }
                      }
                    />
                  ))}

                  {/* Live Snapping Alignment Guides */}
                  {snapGuides.map((sg, idx) => (
                    <div
                      key={`${sg.orientation}-${sg.position}-${idx}`}
                      aria-hidden="true"
                      className="pointer-events-none absolute z-[9200]"
                      style={
                        sg.orientation === 'vertical'
                          ? { left: sg.position, top: 0, bottom: 0, borderLeft: '1px solid #D6533D' }
                          : { top: sg.position, left: 0, right: 0, borderTop: '1px solid #D6533D' }
                      }
                    />
                  ))}

                  {/* Marquee Selection Box */}
                  {marquee && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute z-[9300] border border-[#D6533D] bg-[#D6533D]/10"
                      style={{
                        left: Math.min(marquee.startX, marquee.curX),
                        top: Math.min(marquee.startY, marquee.curY),
                        width: Math.abs(marquee.curX - marquee.startX),
                        height: Math.abs(marquee.curY - marquee.startY),
                      }}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right Property Inspector */}
        {rightOpen && (
          <aside className="w-[276px] shrink-0 h-full overflow-y-auto bg-[var(--surface-primary)] border-l border-[var(--border-primary)] hidden lg:block">
            <InspectorPanel
              page={activePage}
              selectedElements={selectedElements}
              designSystem={activeDS}
              assets={assets}
              onUpdatePage={updatePage}
              onUpdateElements={(ids, updater) => updateElements(ids, updater, true)}
              onAlign={handleAlign}
              onDistribute={handleDistribute}
              onGroup={handleGroup}
              onUngroup={handleUngroup}
              onDuplicateSelected={handleDuplicateSelected}
              onDeleteSelected={handleDeleteSelected}
              onLayerOrder={handleLayerOrder}
              onInsertCoverPreset={insertPreset}
            />
          </aside>
        )}
      </div>

      {/* Bottom Page Navigation Bar */}
      <footer className="h-10 shrink-0 px-4 bg-[var(--surface-primary)] border-t border-[var(--border-primary)] flex items-center justify-between gap-4 text-[11px]">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setLeftOpen((v) => !v)}
            className="hidden md:inline text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {leftOpen ? 'Hide sidebar' : 'Show sidebar'}
          </button>
          <span className="hidden md:inline text-[var(--border-primary)]">|</span>
          <button
            type="button"
            disabled={pageIndex <= 0}
            onClick={() => setActivePageId(pages[pageIndex - 1].id)}
            aria-label="Previous page"
            className="p-1 rounded hover:bg-[var(--surface-primary-hover)] disabled:opacity-35 cursor-pointer"
          >
            <ArrowLeft size={13} />
          </button>
          <div className="flex items-center gap-1 overflow-x-auto max-w-[260px]">
            {pages.map((pg, idx) => (
              <button
                key={pg.id}
                type="button"
                onClick={() => {
                  setActivePageId(pg.id);
                  setSelectedIds([]);
                }}
                className={`px-2 py-0.5 rounded font-mono-num cursor-pointer ${
                  pg.id === activePage.id
                    ? 'bg-[var(--surface-inverted)] text-[var(--text-inverted)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)]'
                }`}
              >
                {idx + 1}
              </button>
            ))}
            <button
              type="button"
              onClick={handleAddPage}
              title="Add page"
              aria-label="Add page"
              className="p-1 rounded text-[var(--text-accent)] hover:bg-[var(--surface-accent-subtle)] cursor-pointer"
            >
              <Plus size={13} weight="bold" />
            </button>
          </div>
          <button
            type="button"
            disabled={pageIndex >= pages.length - 1}
            onClick={() => setActivePageId(pages[pageIndex + 1].id)}
            aria-label="Next page"
            className="p-1 rounded hover:bg-[var(--surface-primary-hover)] disabled:opacity-35 cursor-pointer"
          >
            <ArrowRight size={13} />
          </button>
        </div>

        <div className="flex items-center gap-4 font-mono-num text-[var(--text-tertiary)] shrink-0">
          <span className="hidden sm:inline">
            {activePage.widthMm} × {activePage.heightMm} mm
          </span>
          <span className="hidden sm:inline">
            X:{cursorPos.x} Y:{cursorPos.y}
          </span>
          <span>{activePageElements.length} layers</span>
          <button
            type="button"
            onClick={() => setRightOpen((v) => !v)}
            className="hidden lg:inline font-sans text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {rightOpen ? 'Hide inspector' : 'Inspector'}
          </button>
        </div>
      </footer>

      {/* Preview Studio Overlay */}
      {showPreview && (
        <PreviewStudio
          publication={publication}
          pages={pages}
          elements={elements}
          initialPageIndex={Math.max(0, pageIndex)}
          onClose={() => setShowPreview(false)}
          onOpenExport={() => {
            setShowPreview(false);
            setShowExport(true);
          }}
        />
      )}

      {/* Export Studio Modal */}
      {showExport && (
        <ExportModal
          publication={publication}
          pages={pages}
          elements={elements}
          activePageId={activePage.id}
          onClose={() => setShowExport(false)}
          onNotify={onNotify}
        />
      )}

      {/* Keyboard Shortcuts Modal */}
      {showShortcuts && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md bg-[var(--surface-secondary)] border border-[var(--border-primary)] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="heading-6 text-[var(--text-primary)]">Keyboard shortcuts</h2>
              <button
                type="button"
                onClick={() => setShowShortcuts(false)}
                aria-label="Close shortcuts"
                className="p-1 rounded hover:bg-[var(--surface-primary-hover)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-y-2 gap-x-4 caption-2">
              {[
                ['V', 'Select tool'],
                ['H', 'Pan / hand tool'],
                ['T / R / O / L / F', 'Insert element'],
                ['Double click text', 'Inline edit copy'],
                ['Shift + Click', 'Multi select layers'],
                ['Arrow / Shift+Arrow', 'Nudge 1px / 10px'],
                ['Ctrl / Cmd + G', 'Group selected'],
                ['Ctrl / Cmd + Shift + G', 'Ungroup selected'],
                ['Ctrl / Cmd + Z / Y', 'Undo / Redo'],
                ['Ctrl / Cmd + D', 'Duplicate selected'],
                ['Ctrl / Cmd + S', 'Save now'],
                ['Delete', 'Remove selected'],
              ].map(([key, label]) => (
                <React.Fragment key={key}>
                  <span className="font-mono-num caption-4 text-[var(--text-accent)]">{key}</span>
                  <span className="text-[var(--text-secondary)]">{label}</span>
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
