import React, { useState } from 'react';
import { FloppyDisk, Plus, Trash } from '@phosphor-icons/react';
import { makeClientId } from '../lib/api';
import type { ColorSwatch, DesignSystem, TypographyStylePreset } from '../types';

export function DesignSystemPage({
  systems,
  onSaveSystem,
  onCreateSystem,
}: {
  systems: DesignSystem[];
  onSaveSystem: (ds: DesignSystem) => Promise<void>;
  onCreateSystem: (name: string) => Promise<void>;
}) {
  const [selectedId, setSelectedId] = useState<string>(systems[0]?.id ?? '');
  const active = systems.find((s) => s.id === selectedId) ?? systems[0];
  const [draft, setDraft] = useState<DesignSystem | null>(active ?? null);
  const [newSystemName, setNewSystemName] = useState('');
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    const found = systems.find((s) => s.id === selectedId) ?? systems[0];
    if (found) setDraft(found);
  }, [systems, selectedId]);

  if (!draft) {
    return (
      <div className="p-8 rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] body-3 text-[var(--text-secondary)]">
        Loading design system tokens...
      </div>
    );
  }

  const updateSwatch = (id: string, patch: Partial<ColorSwatch>) => {
    setDraft((prev) =>
      prev
        ? { ...prev, swatches: prev.swatches.map((sw) => (sw.id === id ? { ...sw, ...patch } : sw)) }
        : prev
    );
  };

  const addSwatch = () => {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            swatches: [
              ...prev.swatches,
              { id: makeClientId('sw'), name: 'New Swatch', hex: '#D6533D', role: 'Editorial accent' },
            ],
          }
        : prev
    );
  };

  const updateTypeStyle = (id: string, patch: Partial<TypographyStylePreset>) => {
    setDraft((prev) =>
      prev
        ? { ...prev, typeStyles: prev.typeStyles.map((ts) => (ts.id === id ? { ...ts, ...patch } : ts)) }
        : prev
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveSystem(draft);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="caption-3 text-[var(--text-accent)] mb-1">Design system</p>
          <h1 className="heading-3 text-[var(--text-primary)]">{draft.name}</h1>
          <p className="body-6 text-[var(--text-secondary)] mt-1 max-w-[600px]">
            Reusable color swatches, named typography styles, spacing tokens, and default grid presets linked inside the editorial canvas inspector.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="btn-editorial-primary button-sm inline-flex items-center gap-2 cursor-pointer"
        >
          <FloppyDisk size={16} />
          {saving ? 'Saving...' : 'Save design system'}
        </button>
      </div>

      {/* System switcher */}
      <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-[var(--border-subtle)]">
        {systems.map((sys) => (
          <button
            key={sys.id}
            type="button"
            onClick={() => {
              setSelectedId(sys.id);
              setDraft(sys);
            }}
            className={`button-sm px-3 py-1.5 rounded-md border cursor-pointer transition-colors ${
              sys.id === draft.id
                ? 'bg-[var(--surface-inverted)] text-[var(--text-inverted)] border-[var(--surface-inverted)]'
                : 'bg-[var(--surface-primary)] text-[var(--text-secondary)] border-[var(--border-primary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {sys.name}
          </button>
        ))}
        <div className="flex items-center gap-2 ml-auto">
          <input
            type="text"
            value={newSystemName}
            onChange={(e) => setNewSystemName(e.target.value)}
            placeholder="New system name"
            className="input-editorial w-44"
          />
          <button
            type="button"
            onClick={async () => {
              if (!newSystemName.trim()) return;
              await onCreateSystem(newSystemName.trim());
              setNewSystemName('');
            }}
            className="btn-editorial-secondary button-sm inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus size={14} />
            Create
          </button>
        </div>
      </div>

      {/* Color Swatches */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="heading-6 text-[var(--text-primary)]">Color swatches</h2>
          <button
            type="button"
            onClick={addSwatch}
            className="btn-editorial-secondary button-xsm inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus size={14} />
            Add swatch
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {draft.swatches.map((sw) => (
            <div
              key={sw.id}
              className="bg-[var(--surface-primary)] border border-[var(--border-primary)] rounded-xl p-4 space-y-3"
            >
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={sw.hex}
                  onChange={(e) => updateSwatch(sw.id, { hex: e.target.value })}
                  aria-label={`Color picker for ${sw.name}`}
                  className="w-12 h-12 rounded-lg border border-[var(--border-primary)] cursor-pointer bg-transparent p-0.5 shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <input
                    type="text"
                    value={sw.name}
                    onChange={(e) => updateSwatch(sw.id, { name: e.target.value })}
                    className="input-editorial w-full py-1 px-2"
                  />
                  <input
                    type="text"
                    value={sw.hex}
                    onChange={(e) => updateSwatch(sw.id, { hex: e.target.value })}
                    className="input-editorial w-full py-1 px-2 font-mono-num"
                  />
                </div>
                {draft.swatches.length > 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) =>
                        prev ? { ...prev, swatches: prev.swatches.filter((s) => s.id !== sw.id) } : prev
                      )
                    }
                    aria-label={`Remove ${sw.name}`}
                    className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-error)] hover:bg-[var(--surface-error-subtle)] cursor-pointer"
                  >
                    <Trash size={15} />
                  </button>
                )}
              </div>
              <input
                type="text"
                value={sw.role}
                onChange={(e) => updateSwatch(sw.id, { role: e.target.value })}
                placeholder="Token role"
                className="input-editorial w-full py-1 px-2 caption-5"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Typography Styles */}
      <section className="space-y-4">
        <h2 className="heading-6 text-[var(--text-primary)]">Typography styles</h2>
        <div className="bg-[var(--surface-primary)] border border-[var(--border-primary)] rounded-xl divide-y divide-[var(--border-subtle)]">
          {draft.typeStyles.map((ts) => (
            <div key={ts.id} className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-5 space-y-2">
                <span className="caption-3 text-[var(--text-accent)] block">{ts.name}</span>
                <p
                  className="text-[var(--text-primary)] truncate"
                  style={{
                    fontFamily: `'${ts.fontFamily}', Manrope, sans-serif`,
                    fontSize: `${Math.min(ts.fontSize, 38)}px`,
                    fontWeight: ts.fontWeight,
                    lineHeight: ts.lineHeight,
                    letterSpacing: `${ts.letterSpacing}em`,
                  }}
                >
                  {ts.sample}
                </p>
              </div>
              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="block">
                  <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Size px</span>
                  <input
                    type="number"
                    min={7}
                    max={140}
                    value={ts.fontSize}
                    onChange={(e) => updateTypeStyle(ts.id, { fontSize: Number(e.target.value) || 12 })}
                    className="input-editorial w-full font-mono-num"
                  />
                </label>
                <label className="block">
                  <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Weight</span>
                  <select
                    value={ts.fontWeight}
                    onChange={(e) =>
                      updateTypeStyle(ts.id, { fontWeight: Number(e.target.value) as 400 | 500 | 600 | 700 })
                    }
                    className="input-editorial w-full"
                  >
                    <option value={400}>Regular 400</option>
                    <option value={500}>Medium 500</option>
                    <option value={600}>Semibold 600</option>
                    <option value={700}>Bold 700</option>
                  </select>
                </label>
                <label className="block">
                  <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Line height</span>
                  <input
                    type="number"
                    step={0.05}
                    min={0.8}
                    max={2.6}
                    value={ts.lineHeight}
                    onChange={(e) => updateTypeStyle(ts.id, { lineHeight: Number(e.target.value) || 1.4 })}
                    className="input-editorial w-full font-mono-num"
                  />
                </label>
                <label className="block">
                  <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Color</span>
                  <input
                    type="color"
                    value={ts.color}
                    onChange={(e) => updateTypeStyle(ts.id, { color: e.target.value })}
                    className="w-full h-[38px] rounded-md border border-[var(--border-primary)] bg-transparent p-0.5 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Default Grid Preset */}
      <section className="space-y-4">
        <h2 className="heading-6 text-[var(--text-primary)]">Default page grid preset</h2>
        <div className="bg-[var(--surface-primary)] border border-[var(--border-primary)] rounded-xl p-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <label className="block">
            <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Columns</span>
            <input
              type="number"
              min={1}
              max={16}
              value={draft.defaultGrid.columns}
              onChange={(e) =>
                setDraft((p) =>
                  p ? { ...p, defaultGrid: { ...p.defaultGrid, columns: Number(e.target.value) || 6 } } : p
                )
              }
              className="input-editorial w-full font-mono-num"
            />
          </label>
          <label className="block">
            <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Rows</span>
            <input
              type="number"
              min={1}
              max={16}
              value={draft.defaultGrid.rows}
              onChange={(e) =>
                setDraft((p) =>
                  p ? { ...p, defaultGrid: { ...p.defaultGrid, rows: Number(e.target.value) || 6 } } : p
                )
              }
              className="input-editorial w-full font-mono-num"
            />
          </label>
          <label className="block">
            <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Gutter X</span>
            <input
              type="number"
              min={0}
              max={80}
              value={draft.defaultGrid.gutterX}
              onChange={(e) =>
                setDraft((p) =>
                  p ? { ...p, defaultGrid: { ...p.defaultGrid, gutterX: Number(e.target.value) || 0 } } : p
                )
              }
              className="input-editorial w-full font-mono-num"
            />
          </label>
          <label className="block">
            <span className="caption-5 text-[var(--text-tertiary)] block mb-1">Margin (all)</span>
            <input
              type="number"
              min={0}
              max={160}
              value={draft.defaultGrid.marginTop}
              onChange={(e) => {
                const m = Number(e.target.value) || 0;
                setDraft((p) =>
                  p
                    ? {
                        ...p,
                        defaultGrid: {
                          ...p.defaultGrid,
                          marginTop: m,
                          marginRight: m,
                          marginBottom: m,
                          marginLeft: m,
                        },
                      }
                    : p
                );
              }}
              className="input-editorial w-full font-mono-num"
            />
          </label>
        </div>
      </section>
    </div>
  );
}
