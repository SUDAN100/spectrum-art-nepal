'use client';

import React from 'react';
import { Loader2, X } from 'lucide-react';
import { clsx } from 'clsx';

export function cn(...inputs: (string | false | null | undefined)[]) {
  return clsx(inputs);
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'icon';
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  const variants = {
    primary: 'bg-[#7B302F] text-white hover:bg-[#622524] shadow-sm',
    secondary: 'bg-[#E9E0D9] text-[#292929] hover:bg-[#dfd3ca]',
    outline: 'border border-stone-300 bg-white text-[#292929] hover:bg-[#F8F6F2]',
    ghost: 'text-stone-700 hover:bg-stone-100 hover:text-[#292929]',
    danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs font-medium rounded-lg gap-1.5',
    md: 'px-4 py-2 text-sm font-medium rounded-lg gap-2',
    icon: 'p-2 rounded-lg',
  };
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
}

export function Field({
  label,
  hint,
  required,
  children,
  className,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
        {label}
        {required && <span className="text-red-600 ml-0.5">*</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-[#292929] placeholder:text-stone-400 focus:border-[#7B302F] focus:outline-none focus:ring-2 focus:ring-[#7B302F]/15 transition',
        className
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-[#292929] placeholder:text-stone-400 focus:border-[#7B302F] focus:outline-none focus:ring-2 focus:ring-[#7B302F]/15 transition min-h-[88px]',
        className
      )}
      {...props}
    />
  );
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-[#292929] focus:border-[#7B302F] focus:outline-none focus:ring-2 focus:ring-[#7B302F]/15 transition',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('bg-white border border-stone-200 rounded-xl shadow-sm', className)}>
      {children}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    replied: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    draft: 'bg-stone-100 text-stone-700 border-stone-200',
    read: 'bg-stone-100 text-stone-700 border-stone-200',
    pending_review: 'bg-amber-50 text-amber-800 border-amber-200',
    scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
    upcoming: 'bg-blue-50 text-blue-700 border-blue-200',
    ongoing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    unread: 'bg-rose-50 text-rose-700 border-rose-200',
    cancelled: 'bg-red-50 text-red-700 border-red-200',
    disabled: 'bg-red-50 text-red-700 border-red-200',
    archived: 'bg-stone-200 text-stone-600 border-stone-300',
    super_admin: 'bg-[#7B302F]/10 text-[#7B302F] border-[#7B302F]/25',
    editor: 'bg-blue-50 text-blue-700 border-blue-200',
    author: 'bg-stone-100 text-stone-700 border-stone-200',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border capitalize whitespace-nowrap',
        styles[status] || 'bg-stone-100 text-stone-700 border-stone-200'
      )}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}) {
  return (
    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors',
          checked ? 'bg-[#7B302F]' : 'bg-stone-300'
        )}
      >
        <span
          className={cn(
            'pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transform transition',
            checked ? 'translate-x-4' : 'translate-x-0'
          )}
        />
      </button>
      {label && <span className="text-sm text-stone-700">{label}</span>}
    </label>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-3xl',
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
  footer?: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]">
      <div
        className={cn(
          'w-full bg-white rounded-2xl shadow-2xl border border-stone-200 max-h-[90vh] flex flex-col overflow-hidden',
          maxWidth
        )}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-stone-200 bg-[#F8F6F2]">
          <div>
            <h3 className="text-lg font-semibold text-[#292929] font-heading">{title}</h3>
            {subtitle && <p className="text-xs text-stone-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-500 hover:text-[#292929] hover:bg-stone-200/70 transition"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <div className="px-6 py-3.5 border-t border-stone-200 bg-[#F8F6F2] flex items-center justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Delete',
  onCancel,
  onConfirm,
  loading,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
  loading?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      maxWidth="max-w-md"
      footer={
        <>
          <Button variant="outline" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm text-stone-600 leading-relaxed">{description}</p>
    </Modal>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center bg-white border border-dashed border-stone-300 rounded-xl">
      <div className="w-12 h-12 rounded-full bg-[#F8F6F2] flex items-center justify-center text-[#7B302F] mb-3">
        <Icon className="w-6 h-6" />
      </div>
      <h4 className="text-sm font-semibold text-[#292929]">{title}</h4>
      <p className="text-xs text-stone-500 mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
      <div>
        <h2 className="text-xl font-bold text-[#292929] font-heading">{title}</h2>
        {description && <p className="text-sm text-stone-500 mt-0.5">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
  );
}
