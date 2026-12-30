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
