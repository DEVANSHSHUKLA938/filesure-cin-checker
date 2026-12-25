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

const SEGMENT_LABELS: Record<string, string> = {
  length: "Identifier length",
  format: "Format & symbols",
  listing: "Listing code",
  nic: "NIC code",
  state: "ROC state code",
  year: "Incorporation year",
  companyType: "Company type",
  registration: "Registration serial",
};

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

  // Animated circular SVG gauge dimensions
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

  const topFailureReasons = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      if (item.isValid) continue;
      for (const issue of item.issues) {
        const label = SEGMENT_LABELS[issue.segment] ?? issue.segment;
        counts.set(label, (counts.get(label) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }, [items]);

  return (
    <aside
      aria-label="Quick presets and batch health"
      className="card-elevated flex h-full flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5"
    >
      {!hasData ? (
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
            <Zap className="h-3.5 w-3.5" />
            <span>Quick-Test Presets</span>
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
                className="group flex w-full items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--brand-primary)] hover:bg-[var(--brand-soft)]/50 hover:shadow-xs cursor-pointer"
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
                  className={`ml-2 shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    preset.tone === "valid"
                      ? "border-[var(--brand-border)] bg-[var(--bg-surface)] text-[var(--brand-primary)]"
                      : "border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn-text)]"
                  }`}
                >
                  {preset.tag}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
              <ShieldCheck className="h-4 w-4" />
              <span>Batch Health</span>
            </div>
            <span className="font-mono text-xs font-semibold text-[var(--ink-muted)] tabular-nums">
              {summary.valid}/{summary.total} passed
            </span>
          </div>

          {/* Animated SVG Ring + Valid/Invalid Counts */}
          <div className="mt-3.5 flex items-center gap-4">
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
              <svg
                className="h-20 w-20 -rotate-90"
                viewBox="0 0 80 80"
                aria-hidden="true"
              >
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke="#EAECF0"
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
                  style={{ transition: "stroke-dashoffset 0.55s ease, stroke 0.3s ease" }}
                />
              </svg>
              <span className="absolute font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
                {validPercent}%
              </span>
            </div>

            <div className="grid flex-1 grid-cols-2 gap-2">
              <div className="rounded-lg border border-[var(--valid-border)] bg-[var(--valid-bg)]/60 p-2">
                <div className="flex items-center gap-1 text-[11px] font-medium text-[var(--valid-text)]">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Valid</span>
                </div>
                <p className="mt-0.5 font-mono text-lg font-bold text-[var(--valid-text)] tabular-nums">
                  {summary.valid}
                </p>
              </div>

              <div className="rounded-lg border border-[var(--invalid-border)] bg-[var(--invalid-bg)]/60 p-2">
                <div className="flex items-center gap-1 text-[11px] font-medium text-[var(--invalid-text)]">
                  <AlertCircle className="h-3 w-3" />
                  <span>Issues</span>
                </div>
                <p className="mt-0.5 font-mono text-lg font-bold text-[var(--invalid-text)] tabular-nums">
                  {summary.invalid}
                </p>
              </div>
            </div>
          </div>

          {/* 1-Click Fix All Banner */}
          {summary.fixable > 0 && (
            <button
              type="button"
              onClick={onFixAll}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-teal-300 bg-[#0F4C5C] px-3 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#0B3B48] cursor-pointer"
            >
              <Wand2 className="h-3.5 w-3.5 text-teal-200" />
              <span>
                Auto-fix {summary.fixable}{" "}
                {summary.fixable === 1 ? "typo" : "typos"} in 1 click
              </span>
            </button>
          )}

          {/* Top States Mini Breakdown */}
          {topStates.length > 0 && (
            <div className="mt-3.5 border-t border-[var(--border-hairline)] pt-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                <MapPin className="h-3 w-3 text-[var(--brand-primary)]" />
                <span>Top Valid States</span>
              </div>
              <div className="mt-2 space-y-1.5">
                {topStates.map(([state, count]) => (
                  <div
                    key={state}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="truncate text-[var(--ink-secondary)]">
                      {state}
                    </span>
                    <span className="ml-2 rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink-primary)] tabular-nums">
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top Failure Reasons Mini Breakdown */}
          {topFailureReasons.length > 0 && (
            <div className="mt-3.5 border-t border-[var(--border-hairline)] pt-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                <AlertCircle className="h-3 w-3 text-[var(--invalid-text)]" />
                <span>Top Failure Reasons</span>
              </div>
              <div className="mt-2 space-y-1.5">
                {topFailureReasons.map(([reason, count]) => (
                  <div
                    key={reason}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="truncate text-[var(--ink-secondary)]">
                      {reason}
                    </span>
                    <span className="ml-2 rounded bg-[var(--invalid-bg)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--invalid-text)] tabular-nums">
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
              className={`mt-3 flex w-full items-center gap-2 rounded-lg border border-[var(--warn-border)] bg-[var(--warn-bg)] px-2.5 py-1.5 text-left text-[11px] font-medium text-[var(--warn-text)] ${
                onInspectDuplicates ? "cursor-pointer hover:brightness-98" : "cursor-default"
              }`}
            >
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span>
                {summary.duplicates}{" "}
                {summary.duplicates === 1 ? "duplicate line" : "duplicate lines"}{" "}
                flagged in table.
              </span>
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