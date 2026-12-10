import { cn } from "@/lib/utils";

const BAR_TONES = {
  brand: "bg-primary",
  savings: "bg-brand-strong",
  navy: "bg-navy",
  muted: "bg-muted-foreground/50",
} as const;

export interface BarItem {
  key: string;
  label: string;
  value: number;
  display: string;
  note?: string;
  tone?: keyof typeof BAR_TONES;
}

/**
 * Horizontal bars with every label and value as real text, so the chart is
 * readable on a phone and by screen readers. The summary states the takeaway.
 */
export function BarChart({ items, summary }: { items: BarItem[]; summary: string }) {
  const max = Math.max(0, ...items.map((i) => i.value));
  return (
    <figure>
      <figcaption className="text-sm text-muted-foreground">{summary}</figcaption>
      <ul className="mt-4 space-y-3.5">
        {items.map((item) => (
          <li key={item.key}>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 text-sm">
              <span className="min-w-0 font-medium">{item.label}</span>
              <span className="tabular-nums">
                {item.display}
                {item.note && <span className="text-muted-foreground"> · {item.note}</span>}
              </span>
            </div>
            <div aria-hidden="true" className="mt-1.5 h-2.5 overflow-hidden rounded-sm bg-secondary">
              <div
                className={cn("h-full rounded-sm", BAR_TONES[item.tone ?? "brand"])}
                style={{ width: `${max > 0 ? (item.value / max) * 100 : 0}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </figure>
  );
}
