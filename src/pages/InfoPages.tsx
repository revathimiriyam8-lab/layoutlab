import React from 'react';
import { ArrowLeft } from '@phosphor-icons/react';
import { LayoutLabMark } from '../components/BrandMark';

export function InfoPage({
  type,
  onBackHome,
}: {
  type: 'privacy' | 'terms' | '404';
  onBackHome: () => void;
}) {
  return (
    <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)] px-6 py-12">
      <div className="max-w-[760px] mx-auto">
        <header className="flex items-center justify-between pb-8 mb-12 border-b border-[var(--border-primary)]">
          <button
            type="button"
            onClick={onBackHome}
            className="flex items-center gap-2 title-3 font-semibold text-[var(--text-primary)] cursor-pointer"
          >
            <LayoutLabMark size={20} />
            LayoutLab
          </button>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 caption-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <ArrowLeft size={14} />
            Back home
          </button>
        </header>

        {type === '404' && (
          <div className="py-16 space-y-6">
            <span className="font-mono-num caption-3 text-[var(--text-accent)] block">Error 404</span>
            <h1 className="heading-2 text-[var(--text-primary)]">This page is missing from the issue</h1>
            <p className="body-3 text-[var(--text-secondary)] max-w-[480px]">
              The address you requested could not be found in this publication workspace. Return to the main desk to continue editing.
            </p>
            <button type="button" onClick={onBackHome} className="btn-editorial-primary button-md cursor-pointer">
              Return to LayoutLab
            </button>
          </div>
        )}

        {type === 'privacy' && (
          <article className="space-y-6">
            <h1 className="heading-3 text-[var(--text-primary)]">Privacy policy</h1>
            <p className="caption-2 text-[var(--text-tertiary)]">Updated November 2026</p>
            <p className="body-3 text-[var(--text-secondary)]">
              LayoutLab stores user profiles, publications, pages, elements, preferences, and uploaded images locally inside the application workspace using separate JSON files and a local uploads directory.
            </p>
            <h2 className="heading-6 text-[var(--text-primary)] pt-2">Passwords and sessions</h2>
            <p className="body-3 text-[var(--text-secondary)]">
              Account passwords are never stored in plain text. Each password is hashed with a unique random salt before writing to disk. Session cookies are marked HttpOnly and used strictly to keep your workspace signed in.
            </p>
            <h2 className="heading-6 text-[var(--text-primary)] pt-2">Export control</h2>
            <p className="body-3 text-[var(--text-secondary)]">
              You retain full ownership of your editorial layouts and uploaded photography. Download a full JSON backup of your workspace anytime from the Settings panel.
            </p>
          </article>
        )}

        {type === 'terms' && (
          <article className="space-y-6">
            <h1 className="heading-3 text-[var(--text-primary)]">Terms of use</h1>
            <p className="caption-2 text-[var(--text-tertiary)]">Updated November 2026</p>
            <p className="body-3 text-[var(--text-secondary)]">
              LayoutLab is provided as a browser based publishing studio for designing magazines, broadsheets, brochures, reports, portfolios, and posters.
            </p>
            <h2 className="heading-6 text-[var(--text-primary)] pt-2">Uploaded content</h2>
            <p className="body-3 text-[var(--text-secondary)]">
              Upload only image files you have permission to use in your publications. Supported local upload formats are PNG, JPEG, WebP, and GIF up to 10 MB per file.
            </p>
            <h2 className="heading-6 text-[var(--text-primary)] pt-2">Backups and recovery</h2>
            <p className="body-3 text-[var(--text-secondary)]">
              While LayoutLab writes atomic JSON saves with automatic backup copies, keep periodic exported JSON bundles of important issues before major revisions.
            </p>
          </article>
        )}
      </div>
    </div>
  );
}
