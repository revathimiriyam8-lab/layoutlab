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
          </h3>
        </div>

        <div className="space-y-2">
          <span className="caption-5 text-[var(--text-tertiary)] block">Align to selection / page</span>
          <div className="grid grid-cols-6 gap-1">
            {(
              [
                ['left', AlignLeft, 'Align left'],
                ['center-h', AlignCenterHorizontal, 'Center horizontal'],
                ['right', AlignRight, 'Align right'],
                ['top', AlignTop, 'Align top'],
                ['center-v', AlignCenterVertical, 'Center vertical'],
                ['bottom', AlignBottom, 'Align bottom'],
              ] as const
            ).map(([mode, Icon, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => onAlign(mode)}
                title={label}
                aria-label={label}
                className="p-2 rounded border border-[var(--border-primary)] bg-[var(--surface-primary)] hover:bg-[var(--surface-primary-hover)] flex items-center justify-center cursor-pointer"
              >
                <Icon size={15} />
              </button>
            ))}
          </div>
        </div>

        {selectedElements.length >= 3 && (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => onDistribute('horizontal')} className="btn-editorial-secondary button-xsm cursor-pointer">
              Distribute H
            </button>
            <button type="button" onClick={() => onDistribute('vertical')} className="btn-editorial-secondary button-xsm cursor-pointer">
              Distribute V
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={onGroup} className="btn-editorial-secondary button-xsm inline-flex items-center justify-center gap-1 cursor-pointer">
            <SelectionAll size={14} />
            Group
          </button>
          <button
            type="button"
            disabled={!hasGroup}
            onClick={onUngroup}
            className="btn-editorial-secondary button-xsm inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <SelectionSlash size={14} />
            Ungroup
          </button>
        </div>

        <div className="pt-3 border-t border-[var(--border-subtle)] grid grid-cols-2 gap-2">
          <button type="button" onClick={onDuplicateSelected} className="btn-editorial-secondary button-xsm inline-flex items-center justify-center gap-1 cursor-pointer">
            <Copy size={14} />
            Duplicate
          </button>
          <button
            type="button"
            onClick={onDeleteSelected}
            className="rounded-md px-2.5 py-1.5 button-xsm border border-[var(--border-error)] text-[var(--text-error)] bg-[var(--surface-error-subtle)] inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Trash size={14} />
            Delete
          </button>
        </div>

        <label className="block pt-2">
          <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Opacity</span>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={selectedElements[0].style.opacity ?? 1}
            onChange={(e) => {
              const opacity = Number(e.target.value);
              onUpdateElements(ids, (el) => ({ style: { ...el.style, opacity } }));
            }}
            className="w-full accent-[#D6533D]"
          />
        </label>
      </div>
    );
  }

  // Single Element Inspector
  const el = selectedElements[0];
  const s = el.style;
  const isText = ['text', 'heading', 'quote', 'caption', 'folio'].includes(el.type);
  const isImage = el.type === 'image';
  const isShape = el.type === 'shape' || el.type === 'frame';
  const isLine = el.type === 'line';

  const patchStyle = (patch: Partial<EditorialElement['style']>) => {
    onUpdateElements([el.id], (cur) => ({ style: { ...cur.style, ...patch } }));
  };

  return (
    <div className="p-4 space-y-5">
      {/* Header & Quick Actions */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="caption-3 text-[var(--text-accent)] capitalize">{el.type}</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onUpdateElements([el.id], (c) => ({ locked: !c.locked }))}
              title={el.locked ? 'Unlock element' : 'Lock element'}
              className="p-1.5 rounded hover:bg-[var(--surface-primary-hover)] text-[var(--text-secondary)] cursor-pointer"
            >
              {el.locked ? <Lock size={15} className="text-[var(--text-accent)]" /> : <LockOpen size={15} />}
            </button>
            <button
              type="button"
              onClick={() => onUpdateElements([el.id], (c) => ({ hidden: !c.hidden }))}
              title={el.hidden ? 'Show element' : 'Hide element'}
              className="p-1.5 rounded hover:bg-[var(--surface-primary-hover)] text-[var(--text-secondary)] cursor-pointer"
            >
              {el.hidden ? <EyeSlash size={15} /> : <Eye size={15} />}
            </button>
            <button
              type="button"
              onClick={onDuplicateSelected}
              title="Duplicate"
              className="p-1.5 rounded hover:bg-[var(--surface-primary-hover)] text-[var(--text-secondary)] cursor-pointer"
            >
              <Copy size={15} />
            </button>
            <button
              type="button"
              onClick={onDeleteSelected}
              title="Delete"
              className="p-1.5 rounded hover:bg-[var(--surface-error-subtle)] text-[var(--text-error)] cursor-pointer"
            >
              <Trash size={15} />
            </button>
          </div>
        </div>
        <input
          type="text"
          value={el.name}
          onChange={(e) => onUpdateElements([el.id], () => ({ name: e.target.value }))}
          aria-label="Layer name"
          className="input-editorial w-full py-1.5"
        />
      </div>

      {/* Align & Transform */}
      <div className="space-y-2.5 pt-3 border-t border-[var(--border-subtle)]">
        <div className="grid grid-cols-6 gap-1">
          {(
            [
              ['left', AlignLeft, 'Align left'],
              ['center-h', AlignCenterHorizontal, 'Center horizontal'],
              ['right', AlignRight, 'Align right'],
              ['top', AlignTop, 'Align top'],
              ['center-v', AlignCenterVertical, 'Center vertical'],
              ['bottom', AlignBottom, 'Align bottom'],
            ] as const
          ).map(([mode, Icon, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => onAlign(mode)}
              title={label}
              className="p-1.5 rounded border border-[var(--border-primary)] bg-[var(--surface-primary)] hover:bg-[var(--surface-primary-hover)] flex items-center justify-center cursor-pointer"
            >
              <Icon size={14} />
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">X</span>
            <input
              type="number"
              value={Math.round(el.x)}
              onChange={(e) => onUpdateElements([el.id], () => ({ x: Number(e.target.value) || 0 }))}
              className="input-editorial w-full py-1 font-mono-num"
            />
          </label>
          <label className="block">
            <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Y</span>
            <input
              type="number"
              value={Math.round(el.y)}
              onChange={(e) => onUpdateElements([el.id], () => ({ y: Number(e.target.value) || 0 }))}
              className="input-editorial w-full py-1 font-mono-num"
            />
          </label>
          <label className="block">
            <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Width</span>
            <input
              type="number"
              min={1}
              value={Math.round(el.width)}
              onChange={(e) => onUpdateElements([el.id], () => ({ width: Math.max(1, Number(e.target.value) || 1) }))}
              className="input-editorial w-full py-1 font-mono-num"
            />
          </label>
          <label className="block">
            <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Height</span>
            <input
              type="number"
              min={1}
              value={Math.round(el.height)}
              onChange={(e) => onUpdateElements([el.id], () => ({ height: Math.max(1, Number(e.target.value) || 1) }))}
              className="input-editorial w-full py-1 font-mono-num"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2 items-end">
          <label className="block">
            <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Rotation (°)</span>
            <input
              type="number"
              min={-180}
              max={180}
              value={Math.round(el.rotation)}
              onChange={(e) => onUpdateElements([el.id], () => ({ rotation: Number(e.target.value) || 0 }))}
              className="input-editorial w-full py-1 font-mono-num"
            />
          </label>
          <label className="block">
            <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">
              Opacity {Math.round((s.opacity ?? 1) * 100)}%
            </span>
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={s.opacity ?? 1}
              onChange={(e) => patchStyle({ opacity: Number(e.target.value) })}
              className="w-full accent-[#D6533D]"
            />
          </label>
        </div>

        <div className="grid grid-cols-4 gap-1">
          {(['back', 'backward', 'forward', 'front'] as const).map((dir) => (
            <button
              key={dir}
              type="button"
              onClick={() => onLayerOrder(dir)}
              className="py-1 px-1 rounded border border-[var(--border-primary)] text-[11px] bg-[var(--surface-primary)] hover:bg-[var(--surface-primary-hover)] capitalize cursor-pointer"
            >
              {dir}
            </button>
          ))}
        </div>
      </div>

      {/* Typography Studio */}
      {isText && (
        <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
          <h4 className="caption-3 text-[var(--text-accent)]">Typography studio</h4>

          {designSystem && designSystem.typeStyles.length > 0 && (
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Apply style preset</span>
              <select
                value=""
                onChange={(e) => {
                  const preset = designSystem.typeStyles.find((t) => t.id === e.target.value);
                  if (preset) {
                    patchStyle({
                      fontFamily: preset.fontFamily,
                      fontSize: preset.fontSize,
                      fontWeight: preset.fontWeight,
                      lineHeight: preset.lineHeight,
                      letterSpacing: preset.letterSpacing,
                      textTransform: preset.textTransform,
                      color: preset.color,
                      stylePresetId: preset.id,
                    });
                  }
                }}
                className="input-editorial w-full py-1.5"
              >
                <option value="">Choose preset...</option>
                {designSystem.typeStyles.map((ts) => (
                  <option key={ts.id} value={ts.id}>
                    {ts.name} ({ts.fontSize}px)
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="block">
            <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Content</span>
            <textarea
              rows={3}
              value={el.content}
              onChange={(e) => onUpdateElements([el.id], () => ({ content: e.target.value }))}
              className="input-editorial w-full py-1.5 resize-y"
            />
          </label>

          {el.type === 'quote' && (
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Attribution</span>
              <input
                type="text"
                value={s.attribution || ''}
                onChange={(e) => patchStyle({ attribution: e.target.value })}
                placeholder="Author name"
                className="input-editorial w-full py-1.5"
              />
            </label>
          )}

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Font</span>
              <select
                value={s.fontFamily || 'Manrope'}
                onChange={(e) => patchStyle({ fontFamily: e.target.value })}
                className="input-editorial w-full py-1"
              >
                {FONT_FAMILIES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Weight</span>
              <select
                value={s.fontWeight ?? 400}
                onChange={(e) => patchStyle({ fontWeight: Number(e.target.value) as 400 | 500 | 600 | 700 })}
                className="input-editorial w-full py-1"
              >
                <option value={400}>Regular</option>
                <option value={500}>Medium</option>
                <option value={600}>Semibold</option>
                <option value={700}>Bold</option>
              </select>
            </label>
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Size (px)</span>
              <input
                type="number"
                min={7}
                max={200}
                value={s.fontSize ?? 14}
                onChange={(e) => patchStyle({ fontSize: Math.max(7, Number(e.target.value) || 12) })}
                className="input-editorial w-full py-1 font-mono-num"
              />
            </label>
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Line height</span>
              <input
                type="number"
                step={0.05}
                min={0.8}
                max={3}
                value={s.lineHeight ?? 1.4}
                onChange={(e) => patchStyle({ lineHeight: Number(e.target.value) || 1.4 })}
                className="input-editorial w-full py-1 font-mono-num"
              />
            </label>
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Tracking (em)</span>
              <input
                type="number"
                step={0.01}
                min={-0.1}
                max={0.4}
                value={s.letterSpacing ?? 0}
                onChange={(e) => patchStyle({ letterSpacing: Number(e.target.value) || 0 })}
                className="input-editorial w-full py-1 font-mono-num"
              />
            </label>
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Columns</span>
              <select
                value={s.textColumns ?? 1}
                onChange={(e) => patchStyle({ textColumns: Number(e.target.value) as 1 | 2 | 3 })}
                className="input-editorial w-full py-1"
              >
                <option value={1}>1 column</option>
                <option value={2}>2 columns</option>
                <option value={3}>3 columns</option>
              </select>
            </label>
          </div>

          <div className="flex items-center gap-1">
            {(
              [
                ['left', TextAlignLeft],
                ['center', TextAlignCenter],
                ['right', TextAlignRight],
                ['justify', TextAlignJustify],
              ] as const
            ).map(([align, Icon]) => (
              <button
                key={align}
                type="button"
                onClick={() => patchStyle({ textAlign: align })}
                className={`flex-1 py-1.5 rounded border flex items-center justify-center cursor-pointer ${
                  (s.textAlign ?? 'left') === align
                    ? 'bg-[var(--surface-inverted)] text-[var(--text-inverted)] border-[var(--surface-inverted)]'
                    : 'bg-[var(--surface-primary)] text-[var(--text-secondary)] border-[var(--border-primary)]'
                }`}
              >
                <Icon size={15} />
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 caption-4 text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(s.dropCap)}
                onChange={(e) => patchStyle({ dropCap: e.target.checked })}
                className="accent-[#D6533D]"
              />
              Drop cap
            </label>
            <select
              value={s.textTransform ?? 'none'}
              onChange={(e) => patchStyle({ textTransform: e.target.value as 'none' | 'uppercase' | 'capitalize' })}
              className="input-editorial py-1"
            >
              <option value="none">Normal case</option>
              <option value="uppercase">Uppercase</option>
              <option value="capitalize">Title case</option>
            </select>
          </div>

          <div>
            <span className="caption-5 text-[var(--text-tertiary)] block mb-1.5">Ink color</span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {swatches.map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  title={sw.name}
                  onClick={() => patchStyle({ color: sw.hex })}
                  className={`w-6 h-6 rounded border cursor-pointer ${
                    (s.color || '#24231F').toLowerCase() === sw.hex.toLowerCase()
                      ? 'border-[#D6533D] ring-2 ring-[#D6533D]/30'
                      : 'border-[var(--border-primary)]'
                  }`}
                  style={{ backgroundColor: sw.hex }}
                />
              ))}
              <input
                type="color"
                value={s.color || '#24231F'}
                onChange={(e) => patchStyle({ color: e.target.value })}
                className="w-6 h-6 rounded border border-[var(--border-primary)] bg-transparent p-0 cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Box padding</span>
              <input
                type="number"
                min={0}
                max={64}
                value={s.padding ?? 0}
                onChange={(e) => patchStyle({ padding: Math.max(0, Number(e.target.value) || 0) })}
                className="input-editorial w-full py-1 font-mono-num"
              />
            </label>
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Box fill</span>
              <div className="flex items-center gap-1">
                <input
                  type="color"
                  value={s.backgroundColor && s.backgroundColor !== 'transparent' ? s.backgroundColor : '#FFFFFF'}
                  onChange={(e) => patchStyle({ backgroundColor: e.target.value })}
                  className="w-8 h-[30px] rounded border border-[var(--border-primary)] bg-transparent p-0 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => patchStyle({ backgroundColor: 'transparent' })}
                  className="caption-5 px-2 py-1 rounded border border-[var(--border-primary)] hover:bg-[var(--surface-primary-hover)] cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </label>
          </div>
        </div>
      )}

      {/* Image Composition Studio */}
      {isImage && (
        <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
          <h4 className="caption-3 text-[var(--text-accent)]">Image composition</h4>

          <label className="block">
            <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Swap image</span>
            <select
              value={el.assetUrl || ''}
              onChange={(e) => {
                const chosen = assets.find((a) => a.url === e.target.value);
                onUpdateElements([el.id], () => ({
                  assetUrl: e.target.value,
                  assetAlt: chosen?.alt || el.name,
                }));
              }}
              className="input-editorial w-full py-1.5"
            >
              {assets.map((a) => (
                <option key={a.id} value={a.url}>{a.name}</option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Fit</span>
              <select
                value={s.objectFit ?? 'cover'}
                onChange={(e) => patchStyle({ objectFit: e.target.value as 'cover' | 'contain' | 'fill' })}
                className="input-editorial w-full py-1"
              >
                <option value="cover">Cover crop</option>
                <option value="contain">Contain</option>
                <option value="fill">Stretch</option>
              </select>
            </label>
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Mask shape</span>
              <select
                value={s.maskKind ?? 'none'}
                onChange={(e) => patchStyle({ maskKind: e.target.value as MaskKind })}
                className="input-editorial w-full py-1"
              >
                <option value="none">Rectangle</option>
                <option value="rounded">Rounded</option>
                <option value="circle">Circle / Oval</option>
                <option value="arch">Arch top</option>
                <option value="diamond">Diamond</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">
              Crop zoom {Math.round((s.cropZoom ?? 1) * 100)}%
            </span>
            <input
              type="range"
              min={1}
              max={2.6}
              step={0.05}
              value={s.cropZoom ?? 1}
              onChange={(e) => patchStyle({ cropZoom: Number(e.target.value) })}
              className="w-full accent-[#D6533D]"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Pan X ({s.cropX ?? 50}%)</span>
              <input
                type="range"
                min={0}
                max={100}
                value={s.cropX ?? 50}
                onChange={(e) => patchStyle({ cropX: Number(e.target.value) })}
                className="w-full accent-[#D6533D]"
              />
            </label>
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Pan Y ({s.cropY ?? 50}%)</span>
              <input
                type="range"
                min={0}
                max={100}
                value={s.cropY ?? 50}
                onChange={(e) => patchStyle({ cropY: Number(e.target.value) })}
                className="w-full accent-[#D6533D]"
              />
            </label>
          </div>

          <label className="block">
            <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">
              Grayscale {s.grayscale ?? 0}%
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={s.grayscale ?? 0}
              onChange={(e) => patchStyle({ grayscale: Number(e.target.value) })}
              className="w-full accent-[#D6533D]"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Contrast {s.contrast ?? 100}%</span>
              <input
                type="range"
                min={60}
                max={160}
                value={s.contrast ?? 100}
                onChange={(e) => patchStyle({ contrast: Number(e.target.value) })}
                className="w-full accent-[#D6533D]"
              />
            </label>
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Bright {s.brightness ?? 100}%</span>
              <input
                type="range"
                min={60}
                max={140}
                value={s.brightness ?? 100}
                onChange={(e) => patchStyle({ brightness: Number(e.target.value) })}
                className="w-full accent-[#D6533D]"
              />
            </label>
          </div>
        </div>
      )}

      {/* Shape / Frame / Line */}
      {(isShape || isLine) && (
        <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
          <h4 className="caption-3 text-[var(--text-accent)]">
            {isLine ? 'Rule styling' : 'Shape and border'}
          </h4>

          {isShape && (
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Geometry</span>
              <select
                value={s.shapeKind ?? 'rect'}
                onChange={(e) => patchStyle({ shapeKind: e.target.value as ShapeKind })}
                className="input-editorial w-full py-1"
              >
                <option value="rect">Rectangle</option>
                <option value="ellipse">Circle / Ellipse</option>
                <option value="pill">Pill</option>
                <option value="arch">Arch</option>
                <option value="diamond">Diamond</option>
                <option value="double-rule">Double rule</option>
              </select>
            </label>
          )}

          <div>
            <span className="caption-5 text-[var(--text-tertiary)] block mb-1.5">
              {isLine ? 'Rule color' : 'Fill color'}
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {swatches.map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => patchStyle({ backgroundColor: sw.hex })}
                  className="w-6 h-6 rounded border border-[var(--border-primary)] cursor-pointer"
                  style={{ backgroundColor: sw.hex }}
                />
              ))}
              <input
                type="color"
                value={s.backgroundColor && s.backgroundColor !== 'transparent' ? s.backgroundColor : '#D6533D'}
                onChange={(e) => patchStyle({ backgroundColor: e.target.value })}
                className="w-6 h-6 rounded border border-[var(--border-primary)] bg-transparent p-0 cursor-pointer"
              />
              {isShape && (
                <button
                  type="button"
                  onClick={() => patchStyle({ backgroundColor: 'transparent' })}
                  className="caption-5 px-2 py-0.5 rounded border border-[var(--border-primary)] cursor-pointer"
                >
                  None
                </button>
              )}
            </div>
          </div>

          {isLine ? (
            <label className="block">
              <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Stroke thickness (px)</span>
              <input
                type="number"
                min={1}
                max={24}
                value={s.strokeWidth ?? 1}
                onChange={(e) => patchStyle({ strokeWidth: Math.max(1, Number(e.target.value) || 1) })}
                className="input-editorial w-full py-1 font-mono-num"
              />
            </label>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Border px</span>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={s.borderWidth ?? 0}
                  onChange={(e) => patchStyle({ borderWidth: Math.max(0, Number(e.target.value) || 0) })}
                  className="input-editorial w-full py-1 font-mono-num"
                />
              </label>
              <label className="block">
                <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Border color</span>
                <input
                  type="color"
                  value={s.borderColor || '#24231F'}
                  onChange={(e) => patchStyle({ borderColor: e.target.value })}
                  className="w-full h-[30px] rounded border border-[var(--border-primary)] bg-transparent p-0 cursor-pointer"
                />
              </label>
              <label className="block">
                <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Corner radius</span>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={s.borderRadius ?? 0}
                  onChange={(e) => patchStyle({ borderRadius: Math.max(0, Number(e.target.value) || 0) })}
                  className="input-editorial w-full py-1 font-mono-num"
                />
              </label>
              <label className="block">
                <span className="caption-5 text-[var(--text-tertiary)] block mb-0.5">Shadow</span>
                <select
                  value={s.shadow ?? 'none'}
                  onChange={(e) => patchStyle({ shadow: e.target.value as 'none' | 'subtle' | 'lift' })}
                  className="input-editorial w-full py-1"
                >
                  <option value="none">None</option>
                  <option value="subtle">Subtle</option>
                  <option value="lift">Lift</option>
                </select>
              </label>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
