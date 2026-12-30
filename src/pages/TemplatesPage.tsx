import React, { useMemo, useState } from 'react';
import { PageSurface } from '../components/PageRenderer';
import { makeClientId } from '../lib/api';
import type { EditorialElement, EditorialPage, PublicationCategory, PublicationTemplate } from '../types';

const CATEGORIES: ('All' | PublicationCategory)[] = [
  'All',
  'Magazine',
  'Newspaper',
  'Fashion',
  'Portfolio',
  'Brochure',
  'Report',
  'Poster',
];

function buildPreviewFromTemplate(tpl: PublicationTemplate): { page: EditorialPage; elements: EditorialElement[] } | null {
  const seed = tpl.pages[0];
  if (!seed) return null;
  const now = new Date().toISOString();
  const page: EditorialPage = {
    id: 'preview-pg',
    publicationId: 'preview-pub',
    name: seed.name,
    order: 0,
    isCover: seed.isCover,
    width: seed.width,
    height: seed.height,
    widthMm: seed.widthMm,
    heightMm: seed.heightMm,
    backgroundColor: seed.backgroundColor,
    grid: seed.grid,
    guides: [],
    createdAt: now,
    updatedAt: now,
  };
  const elements: EditorialElement[] = seed.elements.map((el, i) => ({
    ...el,
    id: makeClientId(`prev${i}`),
    pageId: page.id,
    publicationId: page.publicationId,
    createdAt: now,
    updatedAt: now,
  }));
  return { page, elements };
}

export function TemplatesPage({
  templates,
  onUseTemplate,
}: {
  templates: PublicationTemplate[];
  onUseTemplate: (tpl: PublicationTemplate) => void;
}) {
  const [category, setCategory] = useState<'All' | PublicationCategory>('All');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(
    () => templates.filter((t) => (category === 'All' ? true : t.category === category)),
    [templates, category]
  );

  return (
    <div className="space-y-8">
      <div>
        <p className="caption-3 text-[var(--text-accent)] mb-1">Template gallery</p>
        <h1 className="heading-3 text-[var(--text-primary)]">Editorial structures ready to edit</h1>
        <p className="body-6 text-[var(--text-secondary)] mt-1">
          Every template generates live editable text blocks, photography frames, rules, and calibrated margins.
        </p>
