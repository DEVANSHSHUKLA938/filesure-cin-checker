"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  CopyCheck,
  Download,
  Factory,
  FileSearch2,
  MapPin,
  Redo2,
  RotateCcw,
  Search,
  Undo2,
  Wand2,
  XCircle,
} from "lucide-react";
import {
  createNormalizedBatchState,
  selectBatchRow,
  stepSelectedRow,
} from "@/lib/mca/batchStore";
import type { FilterKey, ParsedIdentifier } from "@/lib/mca/types";
import { CinSegmentBadge } from "./CinSegmentBadge";

interface ResultsViewProps {
  items: ParsedIdentifier[];
  totalCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  activeFilter: FilterKey;
  onlyFixable: boolean;
  onlyDuplicates: boolean;
  fixableCount: number;
  duplicateCount: number;
  onToggleFixable: () => void;
  onToggleDuplicates: () => void;
  onResetFilters: () => void;
  onExportCsv: () => void;
  onApplyFix: (lineNumber: number, fixedValue: string, reason: string) => void;
}

interface FixActionRecord {
  lineNumber: number;
  previousValue: string;
  fixedValue: string;
  reason: string;
}

function buildAuditSnapshotMarkdown(
  items: ParsedIdentifier[],
  totalCount: number
): string {
  const valid = items.filter((i) => i.isValid).length;
  const invalid = items.length - valid;
  const fixable = items.filter((i) => Boolean(i.suggestedFix)).length;
  const duplicates = items.filter((i) => i.isDuplicate).length;
  const healthPct =
    items.length > 0 ? Math.round((valid / items.length) * 100) : 0;

  const issueCounts = new Map<string, number>();
  for (const item of items) {
    for (const issue of item.issues) {
      issueCounts.set(issue.segment, (issueCounts.get(issue.segment) ?? 0) + 1);
    }
  }

  const topSegments = Array.from(issueCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([seg, count]) => `${seg} (${count})`)
    .join(", ");

  return [
    "### FileSure MCA21 Batch Audit Snapshot",
    `- **View Scope:** ${items.length} of ${totalCount} identifiers`,
    `- **Health Score:** ${healthPct}% (${valid} valid / ${invalid} invalid)`,
    `- **Auto-Fixable:** ${fixable} | **Duplicates:** ${duplicates}`,
    topSegments ? `- **Top Error Segments:** ${topSegments}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

function ExpandedBreakdown({
  item,
  onApplyFix,
}: {
  item: ParsedIdentifier;
  onApplyFix: (item: ParsedIdentifier) => void;
}) {
  return (
    <div className="min-w-0 space-y-3">
      {item.suggestedFix && (
        <div className="animate-slide-up rounded-lg border border-[var(--brand-border)] bg-[var(--brand-soft)]/55 p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
              Auto-Fix Diff Preview
              {item.suggestedFix.confidence
                ? ` • ${item.suggestedFix.confidence}% confidence`
                : ""}
            </span>
            <button
              type="button"
              onClick={() => onApplyFix(item)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md bg-[var(--brand-primary)] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[var(--brand-hover)]"
            >
              <Wand2 className="h-3 w-3" />
              <span>Apply Fix</span>
            </button>
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="min-w-0 rounded border border-[var(--invalid-border)] bg-[var(--bg-surface)] px-2.5 py-1.5">
              <span className="text-[10px] font-semibold uppercase text-[var(--invalid-text)]">
                Before
              </span>
              <p className="mt-0.5 break-all font-mono text-xs text-[var(--ink-primary)]">
                {item.normalized}
              </p>
            </div>
            <div className="min-w-0 rounded border border-[var(--valid-border)] bg-[var(--bg-surface)] px-2.5 py-1.5">
              <span className="text-[10px] font-semibold uppercase text-[var(--valid-text)]">
                After ({item.suggestedFix.reason})
              </span>
              <p className="mt-0.5 break-all font-mono text-xs font-semibold text-[var(--valid-text)]">
                {item.suggestedFix.value}
              </p>
            </div>
          </div>
        </div>
      )}

      {item.entityKind === "LLP" ? (
        <div className="animate-slide-up rounded-lg border border-[var(--brand-border)] bg-[var(--bg-surface)] p-3.5 text-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
            LLPIN Structure Breakdown
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="min-w-0 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
              <span className="text-[10px] font-medium uppercase text-[var(--ink-muted)]">
                Normalized LLPIN
              </span>
              <p className="mt-1 font-mono text-sm font-bold text-[var(--brand-primary)]">
                {item.normalized}
              </p>
            </div>
            <div className="min-w-0 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
              <span className="text-[10px] font-medium uppercase text-[var(--ink-muted)]">
                Serial Number
              </span>
              <p className="mt-1 font-mono text-sm font-semibold text-[var(--ink-primary)]">
                {item.registrationNumber ?? "Invalid"}
              </p>
            </div>
            <div className="min-w-0 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
              <span className="text-[10px] font-medium uppercase text-[var(--ink-muted)]">
                MCA Rule Note
              </span>
              <p className="mt-1 text-[11px] leading-snug text-[var(--ink-secondary)]">
                LLPINs are sequential national IDs and do not encode ROC state or
                incorporation year.
              </p>
            </div>
          </div>
        </div>
      ) : !item.segments ? (
        <div className="animate-slide-up rounded-lg border border-[var(--invalid-border)] bg-[var(--bg-surface)] p-3.5 text-xs text-[var(--ink-secondary)]">
          <p className="font-semibold text-[var(--invalid-text)]">
            Unable to slice into 6 CIN segments
          </p>
          <p className="mt-1">
            Raw input length is{" "}
            <span className="font-mono font-semibold text-[var(--ink-primary)]">
              {item.normalized.length}
            </span>{" "}
            characters. A valid CIN must be exactly 21 alphanumeric characters,
            and an LLPIN must follow the AAA-1234 format.
          </p>
        </div>
      ) : (
        <div className="animate-slide-up rounded-lg border border-[var(--brand-border)] bg-[var(--bg-surface)] p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
              Full 6-Segment MCA21 Inspection
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {item.companyAge !== null && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#C7D7FE] bg-[#EEF4FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
                  <Calendar className="h-3 w-3 shrink-0" />
                  {item.companyAge === 0
                    ? "Incorporated this year"
                    : `${item.companyAge} ${item.companyAge === 1 ? "year" : "years"} old`}
                </span>
              )}
              {item.industrySector && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-primary)]">
                  <Factory className="h-3 w-3 shrink-0 text-[var(--brand-primary)]" />
                  {item.industrySector}
                </span>
              )}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            <div className="min-w-0 rounded-md border border-[#B9D8E0] bg-[#EAF3F5]/45 p-2.5">
              <span className="font-mono text-xs font-bold text-[#0F4C5C]">
                {item.segments.listingCode}
              </span>
              <p className="mt-1 text-[10px] font-semibold uppercase text-[var(--ink-muted)]">
                1. Listing
              </p>
              <p className="mt-0.5 truncate font-medium text-[var(--ink-primary)]">
                {item.listingStatus}
              </p>
            </div>

            <div className="min-w-0 rounded-md border border-[#D0D5DD] bg-[#F3F4F6]/60 p-2.5">
              <span className="font-mono text-xs font-bold text-[#344054]">
                {item.segments.nicCode}
              </span>
              <p className="mt-1 text-[10px] font-semibold uppercase text-[var(--ink-muted)]">
                2. NIC Code
              </p>
              <p className="mt-0.5 truncate font-medium text-[var(--ink-primary)]">
                {item.industryDivision
                  ? `Div. ${item.industryDivision}`
                  : "Invalid NIC"}
              </p>
            </div>

            <div className="min-w-0 rounded-md border border-[#F9DBAF] bg-[#FEF6EE]/60 p-2.5">
              <span className="font-mono text-xs font-bold text-[#93370D]">
                {item.segments.stateCode}
              </span>
              <p className="mt-1 text-[10px] font-semibold uppercase text-[var(--ink-muted)]">
                3. ROC State
              </p>
              <p className="mt-0.5 flex items-center gap-1 font-medium text-[var(--ink-primary)]">
                <MapPin className="h-3 w-3 shrink-0 text-[#93370D]" />
                <span className="truncate">
                  {item.stateName ?? "Invalid code"}
                </span>
              </p>
            </div>

            <div className="min-w-0 rounded-md border border-[#C7D7FE] bg-[#EEF4FF]/60 p-2.5">
              <span className="font-mono text-xs font-bold text-[#1D4ED8]">
                {item.segments.year}
              </span>
              <p className="mt-1 text-[10px] font-semibold uppercase text-[var(--ink-muted)]">
                4. Inc. Year
              </p>
              <p className="mt-0.5 font-mono font-medium text-[var(--ink-primary)] tabular-nums">
                {item.incorporationYear ?? "Invalid year"}
              </p>
            </div>

            <div className="min-w-0 rounded-md border border-[#ABEFC6] bg-[#ECFDF3]/60 p-2.5">
              <span className="font-mono text-xs font-bold text-[#14532D]">
                {item.segments.companyTypeCode}
              </span>
              <p className="mt-1 text-[10px] font-semibold uppercase text-[var(--ink-muted)]">
                5. Entity Type
              </p>
              <p className="mt-0.5 flex items-center gap-1 font-medium text-[var(--ink-primary)]">
                <Building2 className="h-3 w-3 shrink-0 text-[#14532D]" />
                <span className="truncate">
                  {item.companyTypeLabel ?? "Unrecognized"}
                </span>
              </p>
            </div>

            <div className="min-w-0 rounded-md border border-[#D9D6FE] bg-[#F4F3FF]/60 p-2.5">
              <span className="font-mono text-xs font-bold text-[#4A1FB8]">
                {item.segments.registrationNumber}
              </span>
              <p className="mt-1 text-[10px] font-semibold uppercase text-[var(--ink-muted)]">
                6. ROC Serial
              </p>
              <p className="mt-0.5 font-mono font-medium text-[var(--ink-primary)] tabular-nums">
                #{item.registrationNumber ?? "Invalid"}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ResultsView({
  items,
  totalCount,
  searchQuery,
  onSearchChange,
  activeFilter,
  onlyFixable,
  onlyDuplicates,
  fixableCount,
  duplicateCount,
  onToggleFixable,
  onToggleDuplicates,
  onResetFilters,
  onExportCsv,
  onApplyFix,
}: ResultsViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<FixActionRecord[]>([]);
  const [redoStack, setRedoStack] = useState<FixActionRecord[]>([]);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const batchStore = useMemo(
    () => createNormalizedBatchState(items, expandedId),
    [items, expandedId]
  );

  const activeExpandedId =
    expandedId && batchStore.byId[expandedId] ? expandedId : null;

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => {
      const nextId = prev === id ? null : id;
      return selectBatchRow(batchStore, nextId).selectedId === nextId
        ? nextId
        : null;
    });
  };

  const handleApplyFixWithHistory = (item: ParsedIdentifier) => {
    if (!item.suggestedFix) return;
    const record: FixActionRecord = {
      lineNumber: item.lineNumber,
      previousValue: item.rawInput.trim() || item.normalized,
      fixedValue: item.suggestedFix.value,
      reason: item.suggestedFix.reason,
    };
    setUndoStack((prev) => [...prev, record]);
    setRedoStack([]);
    onApplyFix(item.lineNumber, record.fixedValue, record.reason);
  };

  const handleUndo = () => {
    const last = undoStack[undoStack.length - 1];
    if (!last) return;
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, last]);
    onApplyFix(last.lineNumber, last.previousValue, `Reverted: ${last.reason}`);
  };

  const handleRedo = () => {
    const next = redoStack[redoStack.length - 1];
    if (!next) return;
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev, next]);
    onApplyFix(next.lineNumber, next.fixedValue, next.reason);
  };

  const handleCopyAuditSnapshot = async () => {
    const snapshot = buildAuditSnapshotMarkdown(items, totalCount);
    try {
      await navigator.clipboard.writeText(snapshot);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Clipboard blocked in non-secure context; fail silently without breaking UI
    }
  };

  useEffect(() => {
    if (!activeExpandedId) return;

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === "Escape") {
        setExpandedId(null);
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        const stepped = stepSelectedRow(batchStore, 1);
        setExpandedId(stepped.selectedId);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        const stepped = stepSelectedRow(batchStore, -1);
        setExpandedId(stepped.selectedId);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeExpandedId, batchStore]);

  if (totalCount === 0) {
    return (
      <section className="card-elevated mt-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-12 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--brand-border)] bg-[var(--brand-soft)] text-[var(--brand-primary)]">
          <FileSearch2 className="h-5 w-5" />
        </div>
        <p className="mt-3.5 text-sm font-semibold tracking-tight text-[var(--ink-primary)]">
          No identifiers decoded yet
        </p>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--ink-secondary)]">
          Paste a column of CINs or LLPINs from Excel, drop a{" "}
          <span className="font-semibold text-[var(--ink-primary)]">.csv</span>{" "}
          file above, click{" "}
          <span className="font-semibold text-[var(--brand-primary)]">
            Load sample batch
          </span>
          , or pick one of the quick-test presets.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] text-[var(--ink-muted)]">
          <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono">
            21-char CIN
          </span>
          <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono">
            AAA-1234 LLPIN
          </span>
          <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono">
            1-click Auto-Fix
          </span>
        </div>
      </section>
    );
  }

  const hasAnyActiveFilter =
    activeFilter !== "all" ||
    searchQuery.trim().length > 0 ||
    onlyDuplicates ||
    onlyFixable;

  return (
    <section
      aria-label="Decoded results"
      className="card-elevated mt-4 min-w-0 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
    >
      <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/75 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by CIN, state, sector, year, or error..."
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/15"
            />
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 sm:justify-end">
            <span className="rounded-md bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--ink-secondary)] ring-1 ring-[var(--border-hairline)] tabular-nums">
              Showing{" "}
              <strong className="text-[var(--ink-primary)]">
                {batchStore.order.length}
              </strong>{" "}
              of {totalCount}
            </span>

            {(undoStack.length > 0 || redoStack.length > 0) && (
              <div className="inline-flex shrink-0 items-center overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={undoStack.length === 0}
                  title="Undo last auto-fix"
                  className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span>Undo ({undoStack.length})</span>
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={redoStack.length === 0}
                  title="Redo auto-fix"
                  className="inline-flex cursor-pointer items-center gap-1 border-l border-[var(--border-hairline)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Redo2 className="h-3.5 w-3.5" />
                  <span>Redo</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleCopyAuditSnapshot}
              disabled={batchStore.order.length === 0}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {copiedSummary ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--valid-text)]" />
                  <span className="text-[var(--valid-text)]">Copied Summary</span>
                </>
              ) : (
                <>
                  <ClipboardCopy className="h-3.5 w-3.5" />
                  <span>Copy Summary</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onExportCsv}
              disabled={batchStore.order.length === 0}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[var(--brand-hover)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleFixable}
            aria-pressed={onlyFixable}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              onlyFixable
                ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white"
                : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <Wand2 className="h-3 w-3" />
            <span>Auto-Fixable ({fixableCount})</span>
          </button>

          <button
            type="button"
            onClick={onToggleDuplicates}
            aria-pressed={onlyDuplicates}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              onlyDuplicates
                ? "border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn-text)]"
                : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <CopyCheck className="h-3 w-3" />
            <span>Duplicates ({duplicateCount})</span>
          </button>

          {hasAnyActiveFilter && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset filters</span>
            </button>
          )}
        </div>
      </div>

      {batchStore.order.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-medium text-[var(--ink-primary)]">
            No matching rows found
          </p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Try clearing your search text or resetting active filters.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-primary)] hover:bg-[#DCECEF]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Show all {totalCount} rows</span>
          </button>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/85 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                  <th className="w-14 px-4 py-3">#</th>
                  <th className="px-4 py-3">Identifier</th>
                  <th className="px-4 py-3">Status &amp; Diagnosis</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Listing</th>
                  <th className="px-4 py-3">State</th>
                  <th className="px-4 py-3">Year</th>
                  <th className="px-4 py-3">Company Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {batchStore.order.map((id) => {
                  const item = batchStore.byId[id];
                  if (!item) return null;
                  const isExpanded = activeExpandedId === item.id;

                  return (
                    <Fragment key={item.id}>
                      <tr
                        onClick={() => toggleExpand(item.id)}
                        className={`cursor-pointer align-top transition-colors ${
                          isExpanded
                            ? "bg-[var(--brand-soft)]/35"
                            : item.isValid
                              ? "hover:bg-[var(--bg-canvas)]/80"
                              : "bg-[var(--invalid-bg)]/25 hover:bg-[var(--invalid-bg)]/45"
                        }`}
                      >
                        <td className="px-4 py-3.5 font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                          <div className="flex items-center gap-1.5">
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                            )}
                            <span>{item.lineNumber}</span>
                          </div>
                        </td>

                        <td
                          className="px-4 py-3.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <CinSegmentBadge item={item} />
                        </td>

                        <td className="max-w-xs px-4 py-3.5">
                          {item.isValid ? (
                            <div>
                              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--valid-border)] bg-[var(--valid-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--valid-text)]">
                                <CheckCircle2 className="h-3 w-3" />
                                Valid
                              </span>
                              {item.notice && (
                                <p className="mt-1.5 flex items-start gap-1 text-[11px] leading-snug text-[var(--warn-text)]">
                                  <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                                  <span>{item.notice}</span>
                                </p>
                              )}
                            </div>
                          ) : (
                            <div>
                              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--invalid-border)] bg-[var(--invalid-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--invalid-text)]">
                                <XCircle className="h-3 w-3" />
                                Invalid
                              </span>
                              <ul className="mt-1.5 space-y-1 text-[11px] leading-snug text-[var(--invalid-text)]">
                                {item.issues.map((issue, idx) => (
                                  <li key={idx}>• {issue.message}</li>
                                ))}
                              </ul>

                              {item.suggestedFix && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleApplyFixWithHistory(item);
                                  }}
                                  className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--brand-border)] bg-[var(--brand-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-primary)] transition-colors hover:bg-[#0F4C5C] hover:text-white"
                                >
                                  <Wand2 className="h-3 w-3" />
                                  <span>
                                    Auto-fix ({item.suggestedFix.reason})
                                    {item.suggestedFix.confidence
                                      ? ` • ${item.suggestedFix.confidence}%`
                                      : ""}
                                  </span>
                                </button>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 font-medium text-[var(--ink-primary)]">
                          {item.entityKind}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5">
                          {item.listingStatus === "Listed" ? (
                            <span className="rounded border border-[var(--brand-border)] bg-[var(--brand-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--brand-primary)]">
                              Listed
                            </span>
                          ) : item.listingStatus === "Unlisted" ? (
                            <span className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                              Unlisted
                            </span>
                          ) : (
                            <span className="text-[var(--ink-muted)]">—</span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-[var(--ink-primary)]">
                          {item.stateName ? (
                            <span>
                              {item.stateName}{" "}
                              <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                                ({item.stateCode})
                              </span>
                            </span>
                          ) : (
                            <span className="text-[var(--ink-muted)]">
                              {item.entityKind === "LLP" ? "Not in LLPIN" : "—"}
                            </span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[var(--ink-primary)] tabular-nums">
                          {item.incorporationYear ?? (
                            <span className="font-sans text-[var(--ink-muted)]">
                              {item.entityKind === "LLP" ? "Not in LLPIN" : "—"}
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-[var(--ink-primary)]">
                          {item.companyTypeLabel ? (
                            <div>
                              <span className="font-medium">
                                {item.companyTypeLabel}
                              </span>
                              {item.companyTypeCode && (
                                <span className="ml-1 font-mono text-[11px] text-[var(--ink-muted)]">
                                  ({item.companyTypeCode})
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-[var(--ink-muted)]">—</span>
                          )}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[var(--bg-canvas)]/90">
                          <td colSpan={8} className="px-4 pb-4 pt-2">
                            <ExpandedBreakdown
                              item={item}
                              onApplyFix={handleApplyFixWithHistory}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-[var(--border-hairline)] md:hidden">
            {batchStore.order.map((id) => {
              const item = batchStore.byId[id];
              if (!item) return null;
              const isExpanded = activeExpandedId === item.id;

              return (
                <article
                  key={item.id}
                  className={`min-w-0 p-4 ${
                    item.isValid
                      ? "bg-[var(--bg-surface)]"
                      : "bg-[var(--invalid-bg)]/25"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium text-[var(--ink-muted)] tabular-nums">
                      Line #{item.lineNumber}
                    </span>
                    {item.isValid ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--valid-border)] bg-[var(--valid-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--valid-text)]">
                        <CheckCircle2 className="h-3 w-3" />
                        Valid {item.entityKind}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--invalid-border)] bg-[var(--invalid-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--invalid-text)]">
                        <XCircle className="h-3 w-3" />
                        Invalid
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5">
                    <CinSegmentBadge item={item} />
                  </div>

                  {!item.isValid && item.issues.length > 0 && (
                    <div className="mt-2.5 rounded-lg border border-[var(--invalid-border)] bg-[var(--invalid-bg)] p-2.5 text-xs text-[var(--invalid-text)]">
                      <ul className="space-y-1">
                        {item.issues.map((issue, idx) => (
                          <li key={idx}>• {issue.message}</li>
                        ))}
                      </ul>

                      {item.suggestedFix && (
                        <button
                          type="button"
                          onClick={() => handleApplyFixWithHistory(item)}
                          className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--brand-border)] bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          <Wand2 className="h-3.5 w-3.5" />
                          <span>
                            Auto-fix ({item.suggestedFix.reason})
                            {item.suggestedFix.confidence
                              ? ` • ${item.suggestedFix.confidence}%`
                              : ""}
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  {item.notice && (
                    <div className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-[var(--warn-border)] bg-[var(--warn-bg)] p-2.5 text-xs text-[var(--warn-text)]">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{item.notice}</span>
                    </div>
                  )}

                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-[var(--border-hairline)] pt-3 text-xs">
                    <div className="min-w-0">
                      <dt className="text-[11px] text-[var(--ink-muted)]">
                        Entity
                      </dt>
                      <dd className="mt-0.5 font-medium text-[var(--ink-primary)]">
                        {item.entityKind}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[11px] text-[var(--ink-muted)]">
                        Listing
                      </dt>
                      <dd className="mt-0.5 font-medium text-[var(--ink-primary)]">
                        {item.listingStatus}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[11px] text-[var(--ink-muted)]">
                        State
                      </dt>
                      <dd className="mt-0.5 font-medium text-[var(--ink-primary)]">
                        {item.stateName
                          ? `${item.stateName} (${item.stateCode})`
                          : item.entityKind === "LLP"
                            ? "Not in LLPIN"
                            : "—"}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[11px] text-[var(--ink-muted)]">
                        Inc. Year
                      </dt>
                      <dd className="mt-0.5 font-mono font-medium text-[var(--ink-primary)] tabular-nums">
                        {item.incorporationYear ??
                          (item.entityKind === "LLP" ? "Not in LLPIN" : "—")}
                      </dd>
                    </div>
                    <div className="col-span-2 min-w-0">
                      <dt className="text-[11px] text-[var(--ink-muted)]">
                        Company Type
                      </dt>
                      <dd className="mt-0.5 font-medium text-[var(--ink-primary)]">
                        {item.companyTypeLabel
                          ? `${item.companyTypeLabel} (${item.companyTypeCode})`
                          : "—"}
                      </dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    onClick={() => toggleExpand(item.id)}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[var(--brand-primary)]"
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" />
                        <span>Hide segment breakdown</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" />
                        <span>Inspect full segment breakdown</span>
                      </>
                    )}
                  </button>

                  {isExpanded && (
                    <div className="mt-2.5">
                      <ExpandedBreakdown
                        item={item}
                        onApplyFix={handleApplyFixWithHistory}
                      />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}