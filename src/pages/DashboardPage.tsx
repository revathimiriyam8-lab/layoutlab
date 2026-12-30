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
        <div className="flex items-center justify-between">
          <h2 className="heading-6 text-[var(--text-primary)]">Recent publications</h2>
          {publications.length > 0 && (
            <button
              type="button"
              onClick={onViewAllProjects}
              className="body-5 text-[var(--text-accent)] inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              Open library
              <ArrowRight size={14} />
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((k) => (
              <div key={k} className="rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] overflow-hidden">
                <div className="h-[220px] skeleton-block" />
                <div className="p-4 space-y-2">
                  <div className="h-4 w-2/3 skeleton-block rounded" />
                  <div className="h-3 w-1/2 skeleton-block rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : publications.length === 0 ? (
          <EmptyPublicationsCard onNew={onNewPublication} onBrowseTemplates={onViewAllTemplates} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {publications.slice(0, 6).map((pub) => {
              const scale = pub.coverPage ? Math.min(240 / pub.coverPage.width, 200 / pub.coverPage.height) : 0.28;
              return (
                <button
                  key={pub.id}
                  type="button"
                  onClick={() => onOpenEditor(pub.id)}
                  className="group text-left bg-[var(--surface-primary)] border border-[var(--border-primary)] hover:border-[var(--border-strong)] rounded-xl overflow-hidden transition-colors cursor-pointer flex flex-col"
                >
                  <div className="h-[228px] bg-[var(--surface-desk)] flex items-center justify-center p-4 overflow-hidden border-b border-[var(--border-subtle)]">
                    {pub.coverPage ? (
                      <div className="shadow-sm border border-[#C3BCB0] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]">
                        <PageSurface
                          page={pub.coverPage}
                          elements={pub.coverElements || []}
                          scale={scale}
                        />
                      </div>
                    ) : (
                      <FileText size={32} className="text-[var(--text-muted)]" />
                    )}
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 caption-5 text-[var(--text-tertiary)] mb-1">
                        <span>{pub.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{pub.pageCount} pages</span>
                        <span aria-hidden="true">·</span>
                        <span>{pub.status}</span>
                      </div>
                      <h3 className="title-2 text-[var(--text-primary)] truncate">{pub.title}</h3>
                    </div>
                    <p className="caption-5 text-[var(--text-muted)] inline-flex items-center gap-1">
                      <Clock size={12} />
                      Updated {formatRelativeDate(pub.updatedAt)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom Split: Templates & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="heading-6 text-[var(--text-primary)]">Start from template</h2>
            <button
              type="button"
              onClick={onViewAllTemplates}
              className="body-5 text-[var(--text-accent)] inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              View gallery
              <ArrowRight size={14} />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {templates.slice(0, 4).map((tpl) => (
              <div
                key={tpl.id}
                className="bg-[var(--surface-primary)] border border-[var(--border-primary)] rounded-xl p-4 flex items-center gap-4"
              >
                <div className="w-16 h-20 rounded-md overflow-hidden bg-[var(--surface-tertiary)] shrink-0 border border-[var(--border-subtle)]">
                  {tpl.coverPreviewUrl ? (
                    <img
                      src={tpl.coverPreviewUrl}
                      alt={tpl.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                      <SquaresFour size={18} />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="caption-5 text-[var(--text-tertiary)]">{tpl.category} · {tpl.pageCount}p</p>
                  <p className="title-4 text-[var(--text-primary)] truncate">{tpl.name}</p>
                  <button
                    type="button"
                    onClick={() => onUseTemplate(tpl)}
                    className="caption-3 text-[var(--text-accent)] hover:underline cursor-pointer"
                  >
                    Create edition
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 space-y-4">
          <h2 className="heading-6 text-[var(--text-primary)]">Recent activity</h2>
          <div className="bg-[var(--surface-primary)] border border-[var(--border-primary)] rounded-xl divide-y divide-[var(--border-subtle)]">
            {activity.length === 0 ? (
              <div className="p-6 text-center caption-2 text-[var(--text-tertiary)]">
                Your design activity will appear here as you create, save, and export pages.
              </div>
            ) : (
              activity.slice(0, 6).map((item) => (
                <div key={item.id} className="px-4 py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="body-5 text-[var(--text-primary)]">{item.action}</p>
                    <p className="caption-5 text-[var(--text-tertiary)] truncate">{item.targetName}</p>
                  </div>
                  <span className="caption-5 text-[var(--text-muted)] whitespace-nowrap shrink-0 tabular-nums">
                    {formatRelativeDate(item.createdAt)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
