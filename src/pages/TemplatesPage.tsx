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
      </div>

      <div className="flex items-center gap-1 overflow-x-auto pb-2 border-b border-[var(--border-subtle)]">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`button-xsm px-3 py-1.5 rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              category === cat
                ? 'bg-[var(--surface-inverted)] text-[var(--text-inverted)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((tpl) => {
          const preview = buildPreviewFromTemplate(tpl);
          const scale = preview ? Math.min(240 / preview.page.width, 250 / preview.page.height) : 0.3;
          return (
            <article
              key={tpl.id}
              className="bg-[var(--surface-primary)] border border-[var(--border-primary)] rounded-xl overflow-hidden flex flex-col"
            >
              <div className="h-[280px] bg-[var(--surface-desk)] border-b border-[var(--border-subtle)] flex items-center justify-center p-5 overflow-hidden">
                {preview && (
                  <div className="shadow-sm border border-[#C3BCB0]">
                    <PageSurface page={preview.page} elements={preview.elements} scale={scale} />
                  </div>
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 caption-5 text-[var(--text-tertiary)] mb-1">
                    <span>{tpl.category}</span>
                    <span>·</span>
                    <span className="tabular-nums">{tpl.pageCount} pages</span>
                    <span>·</span>
                    <span className="font-mono-num">{tpl.dimensionsLabel}</span>
                  </div>
                  <h2 className="title-1 text-[var(--text-primary)] mb-1">{tpl.name}</h2>
                  <p className="body-6 text-[var(--text-secondary)]">{tpl.description}</p>
                </div>
                <button
                  type="button"
                  disabled={busyId === tpl.id}
                  onClick={async () => {
                    setBusyId(tpl.id);
                    try {
                      await onUseTemplate(tpl);
                    } finally {
                      setBusyId(null);
                    }
                  }}
                  className="btn-editorial-primary button-sm w-full cursor-pointer"
                >
                  {busyId === tpl.id ? 'Creating publication...' : 'Use template'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
