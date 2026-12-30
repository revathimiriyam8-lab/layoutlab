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
