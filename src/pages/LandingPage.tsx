import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CaretDown,
  Columns,
  DownloadSimple,
  GridFour,
  Image as ImageIcon,
  List,
  Moon,
  Stack,
  Sun,
  TextT,
  X,
} from '@phosphor-icons/react';
import { LayoutLabMark } from '../components/BrandMark';
import type { PublicationTemplate } from '../types';

const HERO_IMG_COVER = '/src/assets/images/editorial_architecture_cover_1798433191299.jpg';
const HERO_IMG_STUDIO = '/src/assets/images/editorial_print_studio_1798433194510.jpg';
const HERO_IMG_CERAMICS = '/src/assets/images/editorial_ceramics_object_1798433193333.jpg';
const HERO_IMG_READING = '/src/assets/images/editorial_modern_interior_1798433194120.jpg';

const TAGLINE_WORDS = [
  'Proportion',
  'turns',
  'rough',
  'drafts',
  'into',
  'lasting',
  'print',
  'stories',
  'built',
  'for',
  'every',
  'reader.',
];

const FAQ_ITEMS = [
  {
    q: 'Does LayoutLab keep text editable when exporting?',
    a: 'Yes. Every page stores text blocks, images, lines, and shapes as independent structured elements. SVG exports keep live vector text nodes, and JSON exports preserve the entire document model for future editing.',
  },
  {
    q: 'What publication formats can I design in the studio?',
    a: 'Start from Magazine A4, US Letter, Newspaper Broadsheet, Editorial Tabloid, Exhibition Poster A3, Landscape Brochure, Square Monograph, or enter custom millimetre dimensions for any page.',
  },
  {
    q: 'Where are my publications and uploaded images stored?',
    a: 'All users, publications, pages, elements, templates, preferences, and design systems are saved directly in separate local JSON files with automatic backup copies. Uploaded images stay in the local uploads folder.',
  },
  {
    q: 'Can I configure columns, gutters, margins, and custom guides?',
    a: 'Yes. Every page includes an independent grid designer with columns, rows, horizontal and vertical gutters, four side margins, optional baseline lines, rulers, and draggable alignment guides.',
  },
  {
    q: 'How does PDF export handle page ordering and dimensions?',
    a: 'The PDF studio builds each page in exact document order using the configured millimetre dimensions. You can export the entire publication, the current page, or a custom range, with optional trim marks.',
  },
  {
    q: 'What if an export format has browser limitations?',
    a: 'PDF and PNG exports capture styled DOM pages at high resolution. If a custom font is unavailable offline, LayoutLab falls back to the nearest system sans face and explains the adjustment before saving. SVG export emits native vector elements directly from document data.',
  },
  {
    q: 'Do I need any external account or API key to run the editor?',
    a: 'No. LayoutLab runs locally with zero external databases, zero paid services, and zero API keys required. Register an account or launch a guest workspace to start laying out pages right away.',
  },
  {
    q: 'Can I reuse brand colors and typography styles across issues?',
    a: 'Yes. Open the Design System studio to save reusable Paper, Ink, accent, and custom swatches alongside named Masthead, Headline, Subhead, Pull Quote, Body Copy, and Caption presets.',
  },
];

function useRevealOnce<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.14 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  return { ref, visible };
}

function TaglineRevealSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeCount, setActiveCount] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      setReduced(true);
      setActiveCount(TAGLINE_WORDS.length);
      return;
    }

    let raf = 0;
    const update = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const start = vh * 0.85;
      const end = vh * 0.25;
      const progress = Math.min(1, Math.max(0, (start - rect.top) / (start - end)));
      setActiveCount(Math.round(progress * TAGLINE_WORDS.length));
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Editorial statement"
      className="py-24 md:py-32 px-6 md:px-12 border-t border-[var(--border-subtle)]"
    >
      <div className="max-w-[1200px] mx-auto">
        <p className="heading-2 max-w-[680px] leading-tight">
          {TAGLINE_WORDS.map((word, idx) => {
            const isLit = reduced || idx < activeCount;
            return (
              <span
                key={`${word}-${idx}`}
                className="inline-block mr-[0.28em] transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  opacity: isLit ? 1 : 0.26,
                  color: 'var(--text-primary)',
                }}
              >
                {word}
              </span>
            );
          })}
        </p>
      </div>
    </section>
  );
}

function InteractiveHeroSpread() {
  const [showGrid, setShowGrid] = useState(true);
  const [accentMode, setAccentMode] = useState<'vermilion' | 'ink'>('vermilion');
  const [columns, setColumns] = useState<4 | 6>(6);
  const accentHex = accentMode === 'vermilion' ? '#D6533D' : '#24231F';

  return (
    <div className="w-full rounded-2xl bg-[var(--surface-primary)] border border-[var(--border-primary)] p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-3">
          <span className="caption-3 text-[var(--text-primary)]">Issue 14 Spread Preview</span>
          <span className="caption-5 text-[var(--text-muted)]">·</span>
          <span className="caption-5 text-[var(--text-tertiary)] font-mono-num">420 × 297 mm</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            className={`button-xsm px-2.5 py-1.5 rounded-md border transition-colors cursor-pointer ${
              showGrid
                ? 'bg-[var(--surface-accent-subtle)] text-[var(--text-accent)] border-[var(--border-accent)]'
                : 'bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-primary)]'
            }`}
          >
            {showGrid ? 'Grid visible' : 'Show grid'}
          </button>
          <button
            type="button"
            onClick={() => setColumns((c) => (c === 6 ? 4 : 6))}
            className="button-xsm px-2.5 py-1.5 rounded-md border bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-primary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer tabular-nums"
          >
            {columns} columns
          </button>
          <button
            type="button"
            onClick={() => setAccentMode((m) => (m === 'vermilion' ? 'ink' : 'vermilion'))}
            className="button-xsm px-2.5 py-1.5 rounded-md border bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-primary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: accentHex }}
            />
            Accent
          </button>
        </div>
      </div>

      {/* Live magazine spread composition */}
      <div className="grid grid-cols-1 md:grid-cols-2 rounded-lg overflow-hidden border border-[var(--border-primary)] bg-[#F6F3ED] text-[#24231F] relative">
        {/* Optional grid overlay */}
        {showGrid && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 grid gap-3 px-5 z-10"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }).map((_, i) => (
              <div
                key={i}
                className="h-full"
                style={{
                  backgroundColor:
                    accentMode === 'vermilion'
                      ? 'rgba(214, 83, 61, 0.07)'
                      : 'rgba(36, 35, 31, 0.05)',
                  borderLeft: `1px solid ${
                    accentMode === 'vermilion'
                      ? 'rgba(214, 83, 61, 0.16)'
                      : 'rgba(36, 35, 31, 0.12)'
                  }`,
                  borderRight: `1px solid ${
                    accentMode === 'vermilion'
                      ? 'rgba(214, 83, 61, 0.16)'
                      : 'rgba(36, 35, 31, 0.12)'
                  }`,
                }}
              />
            ))}
          </div>
        )}

        {/* Left Page */}
        <div className="p-6 md:p-8 flex flex-col justify-between min-h-[340px] relative border-b md:border-b-0 md:border-r border-[#C3BCB0] bg-[#E9E4DA]">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#524F49]">
            <span>KRAFT 14</span>
            <span>Architecture</span>
          </div>
          <div className="my-5">
            <div className="h-[3px] w-12 mb-4" style={{ backgroundColor: accentHex }} />
            <h3 className="text-3xl font-semibold leading-none tracking-tight text-[#24231F] mb-3">
              Light carved
              <br />
              out of stone
            </h3>
            <p className="text-xs leading-relaxed text-[#393732] max-w-[260px]">
              Six civic reading halls measured across autumn daylight without excess glass or noise.
            </p>
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono-num text-[#6E6A62]">
            <span>02</span>
            <span>Basel · Zurich</span>
          </div>
        </div>

        {/* Right Page */}
        <div className="p-6 md:p-8 flex flex-col justify-between min-h-[340px] bg-[#F6F3ED] relative">
          <div className="aspect-[4/3] w-full overflow-hidden bg-[#D7D0C3]">
            <img
              src={HERO_IMG_COVER}
              alt="Concrete brutalist facade with warm sunlit doorway"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="pt-4 flex items-end justify-between gap-4">
            <p className="text-[11px] leading-snug text-[#524F49] max-w-[220px]">
              Fig. 01 Afternoon shadow angle across the south courtyard portal.
            </p>
            <span className="text-[10px] font-mono-num font-medium" style={{ color: accentHex }}>
              03
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LandingPage({
  templates,
  theme,
  onToggleTheme,
  onOpenStudio,
  onOpenLogin,
  onOpenRegister,
  onNavigate,
  isAuthenticated,
}: {
  templates: PublicationTemplate[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenStudio: () => void;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onNavigate: (path: string) => void;
  isAuthenticated: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const benefitsReveal = useRevealOnce<HTMLElement>();
  const showcaseReveal = useRevealOnce<HTMLElement>();
  const workflowReveal = useRevealOnce<HTMLElement>();
  const faqReveal = useRevealOnce<HTMLElement>();

  const navLinks = [
    { label: 'Capabilities', href: '#capabilities' },
    { label: 'Templates', href: '#templates' },
    { label: 'Workflow', href: '#workflow' },
    { label: 'FAQ', href: '#faq' },
  ];

  const benefits = [
    {
      index: '01',
      title: 'Live Swiss grids and snap guides',
      detail: 'Configure columns, rows, gutters, four side margins, and baseline lines per page. Drag guides directly from horizontal and vertical rulers.',
      span: 'md:col-span-7',
      icon: GridFour,
    },
    {
      index: '02',
      title: 'Editable typography at every step',
      detail: 'Set font size, weight, line height, letter spacing, drop caps, and multi column text blocks without flattening copy into pictures.',
      span: 'md:col-span-5',
      icon: TextT,
    },
    {
      index: '03',
      title: 'Image masks and crop control',
      detail: 'Upload local images into your project library, apply arch, circle, or rounded masks, and adjust framing, grayscale, and contrast inline.',
      span: 'md:col-span-5',
      icon: ImageIcon,
    },
    {
      index: '04',
      title: 'PDF, PNG, SVG, and JSON exports',
      detail: 'Deliver print ordered multi page PDFs with exact millimetre dimensions, high resolution page PNGs, editable vector SVGs, and project backups.',
      span: 'md:col-span-7',
      icon: DownloadSimple,
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 btn-editorial-dark button-sm"
      >
        Skip to content
      </a>

      {/* Floating Compact Top Bar — 3 Zones */}
      <header className="fixed top-4 left-0 right-0 z-40 px-4 pointer-events-none flex justify-center">
        <div
          className="pointer-events-auto flex items-center justify-between gap-8 px-4 py-2 rounded-xl border border-[var(--border-primary)] max-w-full"
          style={{
            backgroundColor: 'var(--surface-nav)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          }}
        >
          {/* Zone 1: Single text brand wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2 title-3 font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0"
          >
            <LayoutLabMark size={20} />
            LayoutLab
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-6">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="body-5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-300 whitespace-nowrap shrink-0"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: 1 primary action (plus mobile menu button on small screens) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenStudio}
              className="btn-editorial-primary button-sm cursor-pointer"
            >
              {isAuthenticated ? 'Go to dashboard' : 'Open studio'}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              className="md:hidden w-9 h-9 flex items-center justify-center rounded-md text-[var(--text-primary)] hover:bg-[var(--surface-primary-hover)] transition-colors cursor-pointer"
            >
              {menuOpen ? <X size={20} /> : <List size={20} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile full height blurred menu */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-30 md:hidden flex flex-col justify-center px-8 gap-6"
          style={{
            backgroundColor: theme === 'dark' ? 'rgba(24,24,24,0.96)' : 'rgba(233,228,218,0.96)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
          }}
        >
          {navLinks.map((item, idx) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="heading-4 text-[var(--text-primary)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                transitionDelay: `${Math.min(idx * 60, 360)}ms`,
              }}
            >
              {item.label}
            </a>
          ))}
          <div className="h-[1px] bg-[var(--border-primary)] my-2" />
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenLogin();
              }}
              className="btn-editorial-secondary button-md w-full cursor-pointer"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenRegister();
              }}
              className="btn-editorial-primary button-md w-full cursor-pointer"
            >
              Create account
            </button>
          </div>
        </div>
      )}

      <main id="top">
        <div id="main-content" className="pt-28 md:pt-36 pb-16 px-6 md:px-12">
          <div className="max-w-[1200px] mx-auto">
            {/* Hero Section */}
            <div className="max-w-[680px]">
              <h1 className="heading-1 hero-heading-gradient pb-2">
                Design stories
                <br />
                Shape perspectives
              </h1>
              <p className="body-3 text-[var(--text-secondary)] mt-6 max-w-[620px]">
                LayoutLab is a browser based editorial studio for designing magazine spreads, broadsheets, brochures, posters, and multi page reports on a live Swiss grid.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onOpenStudio}
                  className="btn-editorial-primary button-md inline-flex items-center gap-2 cursor-pointer"
                >
                  Open studio
                  <ArrowRight size={16} weight="bold" />
                </button>
                <span className="caption-2 text-[var(--text-tertiary)]">
                  Runs locally · JSON persistence · No API keys required
                </span>
              </div>
            </div>

            {/* Interactive Editor Spread Preview */}
            <div className="mt-12 md:mt-16">
              <InteractiveHeroSpread />
            </div>
          </div>
        </div>

        {/* Benefits Bento Section */}
        <section
          id="capabilities"
          ref={benefitsReveal.ref}
          className={`py-20 md:py-24 px-6 md:px-12 border-t border-[var(--border-subtle)] reveal-section ${
            benefitsReveal.visible ? 'is-visible' : ''
          }`}
        >
          <div className="max-w-[1200px] mx-auto">
            <div className="max-w-[680px] mb-12">
              <p className="caption-3 text-[var(--text-accent)] mb-3">Publishing capabilities</p>
              <h2 className="heading-3 text-[var(--text-primary)]">
                Built for calm typographic precision across every page
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {benefits.map((b) => {
                const Icon = b.icon;
                return (
                  <article
                    key={b.index}
                    className={`${b.span} bg-[var(--surface-primary)] border border-[var(--border-primary)] rounded-xl p-6 md:p-8 flex flex-col justify-between gap-6`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-num caption-4 text-[var(--text-tertiary)]">{b.index}</span>
                      <Icon size={22} className="text-[var(--text-primary)]" weight="regular" />
                    </div>
                    <div>
                      <h3 className="heading-6 text-[var(--text-primary)] mb-2">{b.title}</h3>
                      <p className="body-6 text-[var(--text-secondary)] max-w-[540px]">{b.detail}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Mandatory B11 Word-by-Word Tagline Reveal */}
        <TaglineRevealSection />

        {/* Editorial Visual Showcase */}
        <section
          ref={showcaseReveal.ref}
          className={`py-20 md:py-24 px-6 md:px-12 border-t border-[var(--border-subtle)] reveal-section ${
            showcaseReveal.visible ? 'is-visible' : ''
          }`}
        >
          <div className="max-w-[1200px] mx-auto space-y-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-5 space-y-4">
                <p className="caption-3 text-[var(--text-accent)]">Layers and document control</p>
                <h2 className="heading-4 text-[var(--text-primary)]">
                  Organize every spread like a print mechanical
                </h2>
                <p className="body-3 text-[var(--text-secondary)]">
                  Group elements, lock background rules, toggle visibility while proofreading, and reorder stacking depth from the Layers panel. Undo and redo snapshots record every edit, while autosave writes safely to disk with automatic backup recovery.
                </p>
                <div className="pt-2 grid grid-cols-2 gap-4">
                  <div className="border border-[var(--border-primary)] rounded-lg p-4 bg-[var(--surface-primary)]">
                    <div className="flex items-center gap-2 title-4 text-[var(--text-primary)] mb-1">
                      <Stack size={16} />
                      Layer groups
                    </div>
                    <p className="caption-5 text-[var(--text-tertiary)]">Multi select, lock, hide, and rename elements cleanly.</p>
                  </div>
                  <div className="border border-[var(--border-primary)] rounded-lg p-4 bg-[var(--surface-primary)]">
                    <div className="flex items-center gap-2 title-4 text-[var(--text-primary)] mb-1">
                      <Columns size={16} />
                      Page manager
                    </div>
                    <p className="caption-5 text-[var(--text-tertiary)]">Create, duplicate, reorder, and preview facing spreads.</p>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-7">
                <div className="rounded-xl overflow-hidden border border-[var(--border-primary)] bg-[var(--surface-primary)] aspect-[4/3]">
                  <img
                    src={HERO_IMG_STUDIO}
                    alt="Overhead flat lay of editorial magazine spreads with steel ruler and swatch book"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7 order-2 lg:order-1">
                <div className="rounded-xl overflow-hidden border border-[var(--border-primary)] bg-[var(--surface-primary)] aspect-[16/9]">
                  <img
                    src={HERO_IMG_READING}
                    alt="Modern museum reading hall with oak tables and natural daylight"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="lg:col-span-5 order-1 lg:order-2 space-y-4">
                <p className="caption-3 text-[var(--text-accent)]">Print inspired clarity</p>
                <h2 className="heading-4 text-[var(--text-primary)]">
                  Paper light mode and darkroom desk view
                </h2>
                <p className="body-3 text-[var(--text-secondary)]">
                  Switch between warm Paper tones tuned for daytime proofreading and a low glare dark desk when reviewing photography and exhibition posters late in the studio.
                </p>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="btn-editorial-secondary button-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
                  {theme === 'light' ? 'Switch to darkroom view' : 'Switch to paper view'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Template Gallery Preview */}
        <section
          id="templates"
          className="py-20 md:py-24 px-6 md:px-12 border-t border-[var(--border-subtle)] bg-[var(--surface-primary)]"
        >
          <div className="max-w-[1200px] mx-auto">
            <div className="flex flex-wrap items-end justify-between gap-6 mb-12">
              <div className="max-w-[620px]">
                <p className="caption-3 text-[var(--text-accent)] mb-3">Starting templates</p>
                <h2 className="heading-3 text-[var(--text-primary)]">
                  Open ready multi page structures and customize every frame
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenStudio}
                className="btn-editorial-secondary button-sm cursor-pointer"
              >
                Browse all templates
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {templates.slice(0, 6).map((tpl) => (
                <article
                  key={tpl.id}
                  className="bg-[var(--surface-secondary)] border border-[var(--border-primary)] rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] bg-[var(--surface-tertiary)] overflow-hidden">
                    <img
                      src={tpl.coverPreviewUrl || HERO_IMG_CERAMICS}
                      alt={`${tpl.name} editorial layout preview`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 caption-5 text-[var(--text-tertiary)] mb-2">
                        <span>{tpl.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{tpl.pageCount} pages</span>
                      </div>
                      <h3 className="title-2 text-[var(--text-primary)] mb-1">{tpl.name}</h3>
                      <p className="body-6 text-[var(--text-secondary)]">{tpl.description}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
                      <span className="caption-5 font-mono-num text-[var(--text-muted)]">
                        {tpl.dimensionsLabel}
                      </span>
                      <button
                        type="button"
                        onClick={onOpenStudio}
                        className="button-xsm text-[var(--text-accent)] hover:underline cursor-pointer"
                      >
                        Use template
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How it works — 3 Steps */}
        <section
          id="workflow"
          ref={workflowReveal.ref}
          className={`py-20 md:py-24 px-6 md:px-12 border-t border-[var(--border-subtle)] reveal-section ${
            workflowReveal.visible ? 'is-visible' : ''
          }`}
        >
          <div className="max-w-[1200px] mx-auto">
            <div className="max-w-[680px] mb-12">
              <p className="caption-3 text-[var(--text-accent)] mb-3">Workflow</p>
              <h2 className="heading-3 text-[var(--text-primary)]">
                From blank sheet to finished publication in three steps
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: '01',
                  title: 'Choose format or template',
                  text: 'Pick a magazine, broadsheet, poster, brochure, report, or square monograph with preconfigured margins and grid proportions.',
                },
                {
                  step: '02',
                  title: 'Compose on the live canvas',
                  text: 'Drag headlines, body columns, pull quotes, shapes, rules, and uploaded images directly onto pages with snapping guides and layer control.',
                },
                {
                  step: '03',
                  title: 'Preview and export cleanly',
                  text: 'Inspect single pages or facing spreads, then download multi page PDFs, crisp PNGs, editable vector SVGs, or portable JSON bundles.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="bg-[var(--surface-primary)] border border-[var(--border-primary)] rounded-xl p-6 space-y-4"
                >
                  <span className="font-mono-num title-1 text-[var(--text-accent)] block">{item.step}</span>
                  <h3 className="title-2 text-[var(--text-primary)]">{item.title}</h3>
                  <p className="body-6 text-[var(--text-secondary)]">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section
          id="faq"
          ref={faqReveal.ref}
          className={`py-20 md:py-24 px-6 md:px-12 border-t border-[var(--border-subtle)] reveal-section ${
            faqReveal.visible ? 'is-visible' : ''
          }`}
        >
          <div className="max-w-[900px] mx-auto">
            <div className="mb-12">
              <p className="caption-3 text-[var(--text-accent)] mb-3">Frequently asked questions</p>
              <h2 className="heading-3 text-[var(--text-primary)]">
                Details about editing, storage, and exports
              </h2>
            </div>

            <div className="border-t border-[var(--border-primary)]">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="border-b border-[var(--border-primary)]">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <span className="title-2 text-[var(--text-primary)]">{item.q}</span>
                      <CaretDown
                        size={18}
                        className={`shrink-0 text-[var(--text-secondary)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="pb-6 pr-8">
                        <p className="body-3 text-[var(--text-secondary)]">{item.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-24 px-6 md:px-12 border-t border-[var(--border-subtle)] bg-[var(--surface-primary)]">
          <div className="max-w-[760px] mx-auto text-center space-y-6">
            <h2 className="heading-2 text-[var(--text-primary)]">
              Start your next publication on a quiet grid
            </h2>
            <p className="body-3 text-[var(--text-secondary)] max-w-[540px] mx-auto">
              Create a free local workspace or step straight into a guest studio with starter magazine and newspaper layouts ready to edit.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenStudio}
                className="btn-editorial-primary button-md inline-flex items-center gap-2 cursor-pointer"
              >
                Open studio
                <ArrowRight size={16} weight="bold" />
              </button>
              {!isAuthenticated && (
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="btn-editorial-secondary button-md cursor-pointer"
                >
                  Sign in
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-primary)] py-12 px-6 md:px-12 bg-[var(--surface-canvas)]">
        <div className="max-w-[1200px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-2">
            <div className="flex items-center gap-2 title-3 font-semibold text-[var(--text-primary)]">
              <LayoutLabMark size={20} />
              LayoutLab
            </div>
            <p className="caption-2 text-[var(--text-tertiary)]">
              Design Stories. Shape Perspectives.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 caption-1 text-[var(--text-secondary)]">
            <button type="button" onClick={() => onNavigate('/login')} className="hover:text-[var(--text-primary)] cursor-pointer">
              Sign in
            </button>
            <button type="button" onClick={() => onNavigate('/register')} className="hover:text-[var(--text-primary)] cursor-pointer">
              Register
            </button>
            <button type="button" onClick={() => onNavigate('/privacy')} className="hover:text-[var(--text-primary)] cursor-pointer">
              Privacy policy
            </button>
            <button type="button" onClick={() => onNavigate('/terms')} className="hover:text-[var(--text-primary)] cursor-pointer">
              Terms of use
            </button>
          </div>
        </div>
        <div className="max-w-[1200px] mx-auto mt-8 pt-6 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-4 caption-5 text-[var(--text-muted)]">
          <span>LayoutLab Editorial Studio</span>
          <span>Local JSON publishing workspace</span>
        </div>
      </footer>
    </div>
  );
}
