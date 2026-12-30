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
                    width: fmt.width,
                    height: fmt.height,
                    widthMm: fmt.widthMm,
                    heightMm: fmt.heightMm,
                  });
                }
              }}
              className="input-editorial w-full py-1.5"
            >
              {PAGE_FORMATS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label} ({f.widthMm} × {f.heightMm} mm)
                </option>
              ))}
              <option value="custom">Custom size</option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Width (px)</span>
              <input
                type="number"
                min={200}
                max={2400}
                value={page.width}
                onChange={(e) => onUpdatePage({ width: Math.max(200, Number(e.target.value) || 595) })}
                className="input-editorial w-full py-1.5 font-mono-num"
              />
            </label>
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Height (px)</span>
              <input
                type="number"
                min={200}
                max={2400}
                value={page.height}
                onChange={(e) => onUpdatePage({ height: Math.max(200, Number(e.target.value) || 842) })}
                className="input-editorial w-full py-1.5 font-mono-num"
              />
            </label>
          </div>

          <div>
            <span className="caption-5 text-[var(--text-tertiary)] block mb-1.5">Paper background</span>
            <div className="flex items-center gap-2 flex-wrap">
              {swatches.map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  title={`${sw.name} (${sw.hex})`}
                  onClick={() => onUpdatePage({ backgroundColor: sw.hex })}
                  className={`w-6 h-6 rounded border cursor-pointer ${
                    page.backgroundColor.toLowerCase() === sw.hex.toLowerCase()
                      ? 'border-[#D6533D] ring-2 ring-[#D6533D]/30'
                      : 'border-[var(--border-primary)]'
                  }`}
                  style={{ backgroundColor: sw.hex }}
                />
              ))}
              <input
                type="color"
                value={page.backgroundColor}
                onChange={(e) => onUpdatePage({ backgroundColor: e.target.value })}
                aria-label="Custom page background color"
                className="w-6 h-6 rounded border border-[var(--border-primary)] bg-transparent p-0 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Grid Designer */}
        <div className="space-y-3 pt-4 border-t border-[var(--border-subtle)]">
          <div className="flex items-center justify-between">
            <h3 className="caption-3 text-[var(--text-accent)]">Grid designer</h3>
            <label className="inline-flex items-center gap-1.5 caption-5 text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={page.grid.enabled}
                onChange={(e) => onUpdatePage({}, { enabled: e.target.checked })}
                className="accent-[#D6533D]"
              />
              Visible
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Columns</span>
              <input
                type="number"
                min={1}
                max={24}
                value={page.grid.columns}
                onChange={(e) => onUpdatePage({}, { columns: Math.max(1, Math.min(24, Number(e.target.value) || 6)) })}
                className="input-editorial w-full py-1.5 font-mono-num"
              />
            </label>
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Rows</span>
              <input
                type="number"
                min={1}
                max={24}
                value={page.grid.rows}
                onChange={(e) => onUpdatePage({}, { rows: Math.max(1, Math.min(24, Number(e.target.value) || 6)) })}
                className="input-editorial w-full py-1.5 font-mono-num"
              />
            </label>
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Gutter X</span>
              <input
                type="number"
                min={0}
                max={80}
                value={page.grid.gutterX}
                onChange={(e) => onUpdatePage({}, { gutterX: Math.max(0, Number(e.target.value) || 0) })}
                className="input-editorial w-full py-1.5 font-mono-num"
              />
            </label>
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Gutter Y</span>
              <input
                type="number"
                min={0}
                max={80}
                value={page.grid.gutterY}
                onChange={(e) => onUpdatePage({}, { gutterY: Math.max(0, Number(e.target.value) || 0) })}
                className="input-editorial w-full py-1.5 font-mono-num"
              />
            </label>
          </div>

          <span className="caption-5 text-[var(--text-tertiary)] block pt-1">Margins (px)</span>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['marginTop', 'Top'],
                ['marginRight', 'Right'],
                ['marginBottom', 'Bottom'],
                ['marginLeft', 'Left'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="block">
                <span className="text-[11px] text-[var(--text-muted)] block mb-0.5">{label}</span>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={page.grid[key]}
                  onChange={(e) => onUpdatePage({}, { [key]: Math.max(0, Number(e.target.value) || 0) })}
                  className="input-editorial w-full py-1 font-mono-num"
                />
              </label>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 body-6 text-[var(--text-primary)] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={page.grid.baselineEnabled}
              onChange={(e) => onUpdatePage({}, { baselineEnabled: e.target.checked })}
              className="accent-[#D6533D]"
            />
            Show baseline grid ({page.grid.baselineStep}px)
          </label>

          {page.guides.length > 0 && (
            <button
              type="button"
              onClick={() => onUpdatePage({ guides: [] })}
              className="btn-editorial-secondary button-xsm w-full cursor-pointer"
            >
              Clear {page.guides.length} custom {page.guides.length === 1 ? 'guide' : 'guides'}
            </button>
          )}
        </div>

        {/* Cover Designer Quick Builder */}
        <div className="space-y-2.5 pt-4 border-t border-[var(--border-subtle)]">
          <h3 className="caption-3 text-[var(--text-accent)]">Cover designer blocks</h3>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => onInsertCoverPreset('masthead')} className="btn-editorial-secondary button-xsm cursor-pointer">
              Masthead
            </button>
            <button type="button" onClick={() => onInsertCoverPreset('issue')} className="btn-editorial-secondary button-xsm cursor-pointer">
              Issue strip
            </button>
            <button type="button" onClick={() => onInsertCoverPreset('headline')} className="btn-editorial-secondary button-xsm cursor-pointer">
              Cover lead
            </button>
            <button type="button" onClick={() => onInsertCoverPreset('index')} className="btn-editorial-secondary button-xsm cursor-pointer">
              Story index
            </button>
          </div>
          <button
            type="button"
            onClick={() => onInsertCoverPreset('cover-photo')}
            className="btn-editorial-secondary button-xsm w-full cursor-pointer"
          >
            Insert full bleed cover photo
          </button>
        </div>
      </div>
    );
  }

  // Multi-selection header
  if (selectedElements.length > 1) {
    const ids = selectedElements.map((e) => e.id);
    const hasGroup = selectedElements.some((e) => Boolean(e.groupId));
    return (
      <div className="p-4 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="caption-3 text-[var(--text-accent)]">
            {selectedElements.length} elements selected
