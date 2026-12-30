import React from 'react';

export function LayoutLabMark({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="4" fill="#24231F" />
      <rect x="6" y="6" width="9" height="20" fill="#E9E4DA" />
      <rect x="17" y="6" width="9" height="9" fill="#D6533D" />
      <rect x="17" y="17" width="9" height="9" fill="#AAA69D" />
    </svg>
  );
}

export function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: { type: 'success' | 'error' | 'info'; message: string } | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;
  const bg =
    toast.type === 'success'
      ? 'bg-[var(--surface-success-subtle)] text-[var(--text-success)] border-[var(--text-success)]'
      : toast.type === 'error'
      ? 'bg-[var(--surface-error-subtle)] text-[var(--text-error)] border-[var(--border-error)]'
      : 'bg-[var(--surface-secondary)] text-[var(--text-primary)] border-[var(--border-primary)]';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-6 right-6 z-50 border rounded-lg px-4 py-3 flex items-center gap-3 max-w-sm shadow-sm ${bg}`}
    >
      <span className="body-5">{toast.message}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="caption-3 underline whitespace-nowrap shrink-0 cursor-pointer"
        aria-label="Dismiss notification"
      >
        Close
      </button>
    </div>
  );
}

export function InlineConfirmModal({
  title,
  description,
  confirmLabel,
  danger,
  onConfirm,
  onCancel,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md bg-[var(--surface-secondary)] border border-[var(--border-primary)] rounded-xl p-6 space-y-4">
        <h3 className="heading-6 text-[var(--text-primary)]">{title}</h3>
        <p className="body-6 text-[var(--text-secondary)]">{description}</p>
        <div className="flex items-center justify-end gap-3 pt-2">
          <button type="button" onClick={onCancel} className="btn-editorial-secondary button-sm cursor-pointer">
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`${danger ? 'bg-[#B43222] hover:bg-[#8C2518] text-white' : 'btn-editorial-primary'} button-sm rounded-md px-3 py-2 cursor-pointer transition-colors`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
