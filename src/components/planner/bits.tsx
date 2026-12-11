import type { ReactNode, SelectHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function PageHeader({ title, intro }: { title: string; intro: string }) {
  return (
    <header className="mb-5">
      <h1 className="text-2xl font-semibold tracking-tight text-navy sm:text-3xl">{title}</h1>
      <p className="mt-1.5 max-w-3xl text-sm text-muted-foreground sm:text-base">{intro}</p>
    </header>
  );
}

export function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-lg border border-border bg-card p-4 sm:p-5", className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {title && <h2 className="text-base font-semibold text-navy sm:text-lg">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const TONES = {
  default: "border-border bg-card",
  brand: "border-brand-strong/40 bg-brand-soft",
  caution: "border-caution border-l-4 bg-caution-soft",
  warning: "border-destructive border-l-4 bg-warning-soft",
} as const;

export type Tone = keyof typeof TONES;

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
  featured = false,
}: {
  label: string;
  value: string;
  hint?: string | undefined;
  tone?: Tone;
  featured?: boolean;
}) {
  return (
    <div className={cn("rounded-lg border p-4", TONES[tone])}>
      <p className="text-xs font-medium text-muted-foreground sm:text-sm">{label}</p>
      <p
        className={cn(
          "mt-1 text-xl font-semibold tabular-nums text-navy sm:text-2xl",
          featured && "text-2xl sm:text-3xl",
          tone === "brand" && "text-brand-strong",
          tone === "warning" && "text-destructive",
          tone === "caution" && "text-caution-foreground",
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function NativeSelect({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-11 w-full min-w-0 rounded-md border border-input bg-card px-3 text-sm text-foreground sm:h-10",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export const inputClass =
  "h-11 w-full min-w-0 rounded-md border border-input bg-card px-3 text-sm tabular-nums text-foreground placeholder:text-muted-foreground aria-invalid:border-destructive sm:h-10";

export function FieldError({ id, message }: { id: string; message: string | null }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-xs font-medium text-destructive">
      {message}
    </p>
  );
}

export function Note({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-xs text-muted-foreground sm:text-sm", className)}>{children}</p>;
}
