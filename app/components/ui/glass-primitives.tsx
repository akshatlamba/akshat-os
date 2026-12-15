"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";

export function PageHero({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <section className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow && (
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C6B8FF]">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#DEE1F8] md:text-[44px] md:leading-[50px]">
          {title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[#C2C5DB]">
          {description}
        </p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </section>
  );
}

export function StatTile({
  label,
  value,
  sublabel,
  tone = "default",
  icon,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  tone?: "default" | "primary" | "secondary" | "tertiary" | "error";
  icon?: ReactNode;
}) {
  const toneClass =
    tone === "primary"
      ? "text-[#DDD4FF]"
      : tone === "secondary"
        ? "text-[#8FCBFF]"
        : tone === "tertiary"
          ? "text-[#E6C58D]"
          : tone === "error"
            ? "text-[#FFB4AB]"
            : "text-[#DEE1F8]";

  return (
    <article className="glass-card p-5 md:p-6">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-[#C2C5DB]">{label}</p>
        {icon && <span className="text-[#C6B8FF]/85">{icon}</span>}
      </div>
      <p
        className={`mt-2 font-display text-3xl font-medium tabular-nums ${toneClass}`}
      >
        {value}
      </p>
      {sublabel && (
        <p className="mt-1.5 font-mono text-xs text-[#8C90A4]">{sublabel}</p>
      )}
    </article>
  );
}

export function ProgressBar({
  percent,
  tone = "primary",
  height = "h-2",
}: {
  percent: number;
  tone?: "primary" | "secondary" | "tertiary" | "error";
  height?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const fillClass =
    tone === "secondary"
      ? "bg-[#8FCBFF]"
      : tone === "tertiary"
        ? "bg-[#E6C58D]"
        : tone === "error"
          ? "bg-[#FFB4AB]"
          : "bg-[#C6B8FF]";

  return (
    <div className={`w-full overflow-hidden rounded-full bg-[#303445] ${height}`}>
      <div
        className={`h-full rounded-full transition-all duration-300 ${fillClass}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function ModalDialog({
  open,
  onClose,
  title,
  maxWidth = "max-w-md",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  maxWidth?: string;
  children: ReactNode;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#090D1D]/80 p-4 backdrop-blur-md"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-[#424658]/70 bg-[#202333]/95 p-6 text-[#DEE1F8] shadow-2xl backdrop-blur-xl ${maxWidth}`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 className="font-display text-2xl font-medium text-[#DEE1F8]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#25293A] text-[#C2C5DB] transition hover:bg-[#303445] hover:text-[#DDD4FF]"
          >
            <X size={17} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#424658]/70 bg-[#171B2B]/50 px-6 py-10 text-center">
      <div className="mb-3 text-[#8C90A4]">{icon}</div>
      <p className="text-sm font-semibold text-[#DEE1F8]">{title}</p>
      <p className="mt-1.5 max-w-sm text-xs leading-5 text-[#C2C5DB]">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
