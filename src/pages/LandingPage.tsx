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
