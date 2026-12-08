import { useEffect, useRef, useState } from "react";

import { useI18n } from "@/i18n";
import type { ErrorKey, Parsed } from "@/lib/energy";
import { cn } from "@/lib/utils";

import { FieldError, inputClass } from "./bits";

interface Props {
  id: string;
  label: string;
  value: number | null;
  validate: (text: string) => Parsed;
  /** Called only with a valid value (or null when empty is allowed). */
  onCommit: (value: number | null) => void;
  allowEmpty?: boolean;
  errorVars?: Record<string, string | number>;
  /** Hide the visible label on wide screens, where a column header names the field. */
  compactLabel?: boolean;
  hint?: string | undefined;
  className?: string;
}

/**
 * A numeric text input that updates the app as you type, but never turns an
 * invalid entry into zero: the entry stays visible with an error until fixed.
 */
export function NumberField({
  id,
  label,
  value,
  validate,
  onCommit,
  allowEmpty = false,
  errorVars,
  compactLabel = false,
  hint,
  className,
}: Props) {
  const { t } = useI18n();
  const [text, setText] = useState(value === null ? "" : String(value));
  const [error, setError] = useState<ErrorKey | null>(null);
  const committed = useRef(value);

  // Follow changes made elsewhere (demo load, edit dialog, clear data).
  useEffect(() => {
    if (value !== committed.current) {
      committed.current = value;
      setText(value === null ? "" : String(value));
      setError(null);
    }
  }, [value]);

  function handle(next: string) {
    setText(next);
    if (next.trim() === "" && allowEmpty) {
      setError(null);
      committed.current = null;
      onCommit(null);
      return;
    }
    const result = validate(next);
    if (result.ok) {
      setError(null);
      committed.current = result.value;
      onCommit(result.value);
    } else {
      setError(result.error);
    }
  }

  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ");

  return (
    <div className={cn("min-w-0", className)}>
      <label
        htmlFor={id}
        className={cn(
          "mb-1 block text-xs font-medium text-muted-foreground",
          compactLabel && "lg:sr-only",
        )}
      >
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={text}
        onChange={(e) => handle(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={inputClass}
      />
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      <FieldError id={errorId} message={error ? t(error, errorVars) : null} />
    </div>
  );
}
