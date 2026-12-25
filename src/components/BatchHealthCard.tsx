"use client";

import { useMemo } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Layers,
  MapPin,
  ShieldCheck,
  Wand2,
  Zap,
} from "lucide-react";
import type { BatchSummary, ParsedIdentifier } from "@/lib/mca/types";

interface QuickPreset {
  label: string;
  tag: string;
  value: string;
  tone: "valid" | "trap";
}

const QUICK_PRESETS: QuickPreset[] = [
  {
    label: "Reliance Industries",
    tag: "Listed CIN",
    value: "L17110MH1973PLC019786",
    tone: "valid",
  },
  {
    label: "FileSure India",
    tag: "Pvt Ltd CIN",
    value: "U62013MH2023PTC411571",
    tone: "valid",
  },
  {
    label: "Standard LLP",
    tag: "LLPIN",
    value: "AAA-1234",
    tone: "valid",
  },
  {
    label: "Telangana 'TS' Trap",
    tag: "Auto-Fixable",
    value: "L17110TS2021PTC123456",
    tone: "trap",
  },
];

interface BatchHealthCardProps {
  summary: BatchSummary;
  items: ParsedIdentifier[];
  onQuickAdd: (identifier: string) => void;
  onFixAll: () => void;
  onInspectDuplicates?: () => void;
}

export function BatchHealthCard({
  summary,
  items,
  onQuickAdd,
  onFixAll,
  onInspectDuplicates,
}: BatchHealthCardProps) {
  const hasData = summary.total > 0;
  const validPercent = hasData
    ? Math.round((summary.valid / summary.total) * 100)
    : 0;

  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (validPercent / 100) * circumference;

  const ringColor =
    validPercent === 100
      ? "#15803D"
      : validPercent >= 60
        ? "#0F4C5C"
        : validPercent > 0
          ? "#D97706"
          : "#DC2626";

  const topStates = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      if (item.isValid && item.stateName) {
        counts.set(item.stateName, (counts.get(item.stateName) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }, [items]);

  return (
    <aside
      aria-label="Quick presets and batch health"
      className="card-elevated flex h-full min-w-0 flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5"
    >
      {!hasData ? (
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
              <Zap className="h-3.5 w-3.5 shrink-0" />
              <span>Quick-Test Presets</span>
            </div>
            <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--ink-muted)]">
              4 samples
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Click any identifier below to test decoding, segment breakdown, and
            1-click typo auto-fix.
          </p>

          <div className="mt-3.5 space-y-2">
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => onQuickAdd(preset.value)}
                className={`group flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg border border-l-[3px] px-3 py-2.5 text-left transition-all hover:-translate-y-0.5 hover:shadow-xs ${
                  preset.tone === "valid"
                    ? "border-[var(--border-hairline)] border-l-[var(--brand-primary)] bg-[var(--bg-canvas)]/75 hover:border-[var(--brand-border)] hover:bg-[var(--brand-soft)]/45"
                    : "border-[var(--warn-border)]/80 border-l-[#D97706] bg-[var(--warn-bg)]/45 hover:border-[var(--warn-border)] hover:bg-[var(--warn-bg)]/75"
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                    {preset.label}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-[var(--ink-muted)]">
                    {preset.value}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    preset.tone === "valid"
                      ? "border-[var(--brand-border)] bg-[var(--bg-surface)] text-[var(--brand-primary)]"
                      : "border-[var(--warn-border)] bg-[var(--bg-surface)] text-[var(--warn-text)]"
                  }`}
                >
                  {preset.tag}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Batch Health</span>
            </div>
            <span className="shrink-0 rounded bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink-primary)] tabular-nums">
              {summary.valid}/{summary.total} passed
            </span>
          </div>

          <div className="mt-3.5 flex items-center gap-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-3">
            <div
              className="relative flex h-20 w-20 shrink-0 items-center justify-center"
              style={{ width: 80, height: 80, minWidth: 80, minHeight: 80 }}
            >
              <svg
                data-allow-scale="true"
                width={80}
                height={80}
                viewBox="0 0 80 80"
                aria-hidden="true"
                className="block h-20 w-20 -rotate-90"
                style={{ width: 80, height: 80, maxWidth: "none" }}
              >
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke="#E4E7EC"
                  strokeWidth="7"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke={ringColor}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  style={{
                    transition:
                      "stroke-dashoffset 0.55s ease, stroke 0.3s ease",
                  }}
                />
              </svg>
              <span
                className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center font-mono text-base font-bold tabular-nums"
                style={{ color: "#101828" }}
              >
                {validPercent}%
              </span>
            </div>

            <div className="grid min-w-0 flex-1 grid-cols-2 gap-2">
              <div className="min-w-0 rounded-lg border border-[var(--valid-border)] bg-[var(--valid-bg)]/80 p-2.5">
                <div className="flex items-center gap-1 text-[11px] font-medium text-[var(--valid-text)]">
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                  <span className="truncate">Valid</span>
                </div>
                <p className="mt-0.5 font-mono text-lg font-bold text-[var(--valid-text)] tabular-nums">
                  {summary.valid}
                </p>
              </div>

              <div className="min-w-0 rounded-lg border border-[var(--invalid-border)] bg-[var(--invalid-bg)]/80 p-2.5">
                <div className="flex items-center gap-1 text-[11px] font-medium text-[var(--invalid-text)]">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  <span className="truncate">Issues</span>
                </div>
                <p className="mt-0.5 font-mono text-lg font-bold text-[var(--invalid-text)] tabular-nums">
                  {summary.invalid}
                </p>
              </div>
            </div>
          </div>

          {summary.fixable > 0 && (
            <button
              type="button"
              onClick={onFixAll}
              className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-teal-300/40 bg-[#0F4C5C] px-3 py-2 text-xs font-semibold text-white shadow-2xs transition-all hover:bg-[#0B3B48]"
            >
              <Wand2 className="h-3.5 w-3.5 shrink-0 text-teal-200" />
              <span className="truncate">
                Auto-fix {summary.fixable}{" "}
                {summary.fixable === 1 ? "typo" : "typos"} in 1 click
              </span>
            </button>
          )}

          {topStates.length > 0 && (
            <div className="mt-3.5 border-t border-[var(--border-hairline)] pt-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                <MapPin className="h-3 w-3 shrink-0 text-[var(--brand-primary)]" />
                <span>Top Valid States</span>
              </div>
              <div className="mt-2 space-y-1.5">
                {topStates.map(([state, count]) => (
                  <div
                    key={state}
                    className="flex items-center justify-between gap-2 rounded-md bg-[var(--bg-canvas)]/70 px-2 py-1 text-xs"
                  >
                    <span className="truncate text-[var(--ink-secondary)]">
                      {state}
                    </span>
                    <span className="shrink-0 rounded bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink-primary)] ring-1 ring-[var(--border-hairline)] tabular-nums">
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {summary.duplicates > 0 && (
            <button
              type="button"
              onClick={onInspectDuplicates}
              disabled={!onInspectDuplicates}
              className="mt-3 flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-[var(--warn-border)] bg-[var(--warn-bg)] px-2.5 py-2 text-left text-[11px] font-medium text-[var(--warn-text)] transition-colors hover:opacity-95 disabled:cursor-default"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Layers className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {summary.duplicates}{" "}
                  {summary.duplicates === 1
                    ? "duplicate line"
                    : "duplicate lines"}{" "}
                  flagged in table.
                </span>
              </span>
              {onInspectDuplicates && (
                <span className="shrink-0 font-semibold underline">
                  Review
                </span>
              )}
            </button>
          )}
        </div>
      )}

      <p className="mt-4 border-t border-[var(--border-hairline)] pt-2.5 text-[11px] text-[var(--ink-muted)]">
        Click any row below to inspect its full MCA segment breakdown.
      </p>
    </aside>
  );
}