import React from 'react';
import {
  AlignBottom,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignLeft,
  AlignRight,
  AlignTop,
  Copy,
  Eye,
  EyeSlash,
  SelectionAll,
  SelectionSlash,
  Lock,
  LockOpen,
  TextAlignCenter,
  TextAlignJustify,
  TextAlignLeft,
  TextAlignRight,
  Trash,
} from '@phosphor-icons/react';
import {
  PAGE_FORMATS,
  type DesignSystem,
  type EditorialAsset,
  type EditorialElement,
  type EditorialPage,
  type GridConfig,
  type MaskKind,
  type ShapeKind,
} from '../../types';

const FONT_FAMILIES = ['Manrope', 'Geist Mono', 'Georgia', 'Times New Roman'];

export function InspectorPanel({
  page,
  selectedElements,
  designSystem,
  assets,
  onUpdatePage,
  onUpdateElements,
  onAlign,
  onDistribute,
  onGroup,
  onUngroup,
  onDuplicateSelected,
  onDeleteSelected,
  onLayerOrder,
  onInsertCoverPreset,
}: {
  page: EditorialPage;
  selectedElements: EditorialElement[];
  designSystem: DesignSystem | null;
  assets: EditorialAsset[];
  onUpdatePage: (patch: Partial<EditorialPage>, gridPatch?: Partial<GridConfig>) => void;
  onUpdateElements: (ids: string[], patch: (el: EditorialElement) => Partial<EditorialElement>) => void;
  onAlign: (mode: 'left' | 'center-h' | 'right' | 'top' | 'center-v' | 'bottom') => void;
  onDistribute: (axis: 'horizontal' | 'vertical') => void;
  onGroup: () => void;
  onUngroup: () => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onLayerOrder: (dir: 'front' | 'forward' | 'backward' | 'back') => void;
  onInsertCoverPreset: (preset: 'masthead' | 'issue' | 'headline' | 'index' | 'cover-photo') => void;
}) {
  const swatches = designSystem?.swatches ?? [
    { id: 's1', name: 'Paper', hex: '#E9E4DA', role: '' },
    { id: 's2', name: 'Alabaster', hex: '#F6F3ED', role: '' },
    { id: 's3', name: 'Ink', hex: '#24231F', role: '' },
    { id: 's4', name: 'Vermilion', hex: '#D6533D', role: '' },
    { id: 's5', name: 'Stone', hex: '#AAA69D', role: '' },
  ];

  // Empty selection => Page, Grid Designer & Cover Designer
  if (selectedElements.length === 0) {
    return (
      <div className="p-4 space-y-6">
        <div className="space-y-3">
          <h3 className="caption-3 text-[var(--text-accent)]">Page settings</h3>
          <label className="block">
            <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Page name</span>
            <input
              type="text"
              value={page.name}
              onChange={(e) => onUpdatePage({ name: e.target.value })}
              className="input-editorial w-full py-1.5"
            />
          </label>
          <label className="inline-flex items-center gap-2 body-6 text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={page.isCover}
              onChange={(e) => onUpdatePage({ isCover: e.target.checked })}
              className="accent-[#D6533D]"
            />
            Mark as cover page
          </label>

          <label className="block">
            <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Format preset</span>
            <select
              value={
                PAGE_FORMATS.find((f) => f.width === page.width && f.height === page.height)?.id ?? 'custom'
              }
              onChange={(e) => {
                const fmt = PAGE_FORMATS.find((f) => f.id === e.target.value);
                if (fmt) {
                  onUpdatePage({
