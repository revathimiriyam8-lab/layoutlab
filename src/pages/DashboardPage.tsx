import React from 'react';
import { ArrowRight, Clock, FileText, Plus, SquaresFour } from '@phosphor-icons/react';
import { PageSurface } from '../components/PageRenderer';
import { EmptyPublicationsCard } from '../components/WorkspaceShell';
import { formatRelativeDate, type EnrichedPublication } from '../lib/api';
import type { ActivityItem, PublicationTemplate, UserProfile } from '../types';

export function DashboardPage({
  user,
  publications,
  templates,
  activity,
  loading,
  onOpenEditor,
  onNewPublication,
  onUseTemplate,
  onViewAllProjects,
  onViewAllTemplates,
}: {
  user: UserProfile;
  publications: EnrichedPublication[];
  templates: PublicationTemplate[];
  activity: ActivityItem[];
  loading: boolean;
  onOpenEditor: (pubId: string) => void;
  onNewPublication: () => void;
  onUseTemplate: (tpl: PublicationTemplate) => void;
  onViewAllProjects: () => void;
  onViewAllTemplates: () => void;
}) {
  const totalPages = publications.reduce((sum, p) => sum + (p.pageCount || 0), 0);
  const totalElements = publications.reduce((sum, p) => sum + (p.elementCount || 0), 0);

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="caption-3 text-[var(--text-accent)] mb-1">Workspace desk</p>
          <h1 className="heading-3 text-[var(--text-primary)]">
            Welcome back, {user.name.split(' ')[0]}
          </h1>
          <p className="body-6 text-[var(--text-secondary)] mt-1">
            {user.studioName || 'Editorial Studio'} · Manage publications, templates, and design activity.
          </p>
        </div>
        <button
          type="button"
          onClick={onNewPublication}
          className="btn-editorial-primary button-sm inline-flex items-center gap-2 cursor-pointer"
        >
          <Plus size={16} weight="bold" />
          New publication
        </button>
      </div>

      {/* Summary Metrics Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Publications', value: publications.length },
          { label: 'Total pages', value: totalPages },
          { label: 'Canvas elements', value: totalElements },
          { label: 'Templates ready', value: templates.length },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-[var(--surface-primary)] border border-[var(--border-primary)] rounded-xl p-5"
          >
            <p className="caption-4 text-[var(--text-tertiary)] mb-2">{stat.label}</p>
            <p className="heading-4 font-mono-num text-[var(--text-primary)]">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Recent Publications */}
      <section className="space-y-4">
