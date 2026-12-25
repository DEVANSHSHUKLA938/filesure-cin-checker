"use client";

import { Fragment, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Factory,
  GitCompareArrows,
  Layers,
  MapPin,
  Redo2,
  RotateCcw,
  Search,
  Undo2,
  Wand2,
  XCircle,
} from "lucide-react";
import type { FilterKey, ParsedIdentifier } from "@/lib/mca/types";
import { CinSegmentBadge } from "./CinSegmentBadge";

export type SubFilterKey = "none" | "fixable" | "duplicates";

interface ResultsViewProps {
  items: ParsedIdentifier[];
  totalCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  activeFilter: FilterKey;
  onResetFilters: () => void;
  onExportCsv: () => void;
  onApplyFix: (lineNumber: number, fixedValue: string, reason: string) => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onCopySummary?: () => void;
  subFilter?: SubFilterKey;
  onSubFilterChange?: (next: SubFilterKey) => void;
}

function CharacterDiffPreview({
  before,
  after,
  reason,
}: {
  before: string;
  after: string;
  reason: string;
}) {
  const maxLen = Math.max(before.length, after.length);
  const chars = Array.from({ length: maxLen }, (_, idx) => {
    const prevChar = before[idx] ?? "";
    const nextChar = after[idx] ?? "";
    return {
      idx,
      prevChar,
      nextChar,
      changed: prevChar !== nextChar,
    };
  });

  return (
    <div className="mt-2 rounded-md border border-[var(--brand-border)] bg-[var(--bg-canvas)] px-2.5 py-2 text-[11px]">
      <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
        <span>Before → After Diff</span>
        <span className="font-mono text-[var(--brand-primary)]">{reason}</span>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
        <span className="rounded bg-[var(--invalid-bg)] px-1.5 py-0.5 text-[var(--invalid-text)] line-through">
          {before}
        </span>
        <ArrowRight className="h-3 w-3 shrink-0 text-[var(--ink-muted)]" />
        <span className="rounded bg-[var(--valid-bg)] px-1.5 py-0.5 font-semibold text-[var(--valid-text)]">
          {chars.map((c) =>
            c.changed ? (
              <mark
                key={c.idx}
                className="rounded bg-emerald-200/90 px-0.5 text-emerald-950"
              >
                {c.nextChar}
              </mark>
            ) : (
              <span key={c.idx}>{c.nextChar}</span>
            )
          )}
        </span>
      </div>
    </div>
  );
}

function DuplicateCollisionInspector({
  item,
  firstOccurrence,
}: {
  item: ParsedIdentifier;
  firstOccurrence?: ParsedIdentifier;
}) {
  const hasDuplicate = item.isDuplicate && item.duplicateOfLine !== null;
  const hasNormalizedCollision = Boolean(item.collision?.normalizedCollision);

  if (!hasDuplicate && !hasNormalizedCollision) return null;

  const targetLine = hasDuplicate
    ? item.duplicateOfLine
    : null;
  const canonicalKey = item.collision?.canonicalKey ?? item.normalized;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="mt-2 rounded-md border border-[var(--warn-border)] bg-[var(--warn-bg)]/80 px-2.5 py-2 text-[11px] text-[var(--warn-text)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-1">
        <span className="inline-flex items-center gap-1 font-semibold">
          <GitCompareArrows className="h-3 w-3 shrink-0" />
          {hasDuplicate
            ? `Exact Duplicate of Line #${targetLine}`
            : "Normalization Collision"}
        </span>
        {hasNormalizedCollision && (
          <span className="rounded border border-amber-400/70 bg-amber-100/90 px-1.5 py-0.2 font-mono text-[10px] font-semibold text-amber-950">
            Canonical Collision
          </span>
        )}
      </div>

      <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        <div className="rounded border border-[var(--warn-border)]/70 bg-[var(--bg-surface)]/90 px-2 py-1">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            {targetLine ? `First Seen (Line #${targetLine})` : "Canonical Key"}
          </span>
          <span className="mt-0.5 block truncate font-mono text-[11px] font-semibold text-[var(--ink-primary)]">
            {firstOccurrence ? firstOccurrence.rawInput : canonicalKey}
          </span>
        </div>

        <div className="rounded border border-[var(--warn-border)]/70 bg-[var(--bg-surface)]/90 px-2 py-1">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Current (Line #{item.lineNumber})
          </span>
          <span className="mt-0.5 block truncate font-mono text-[11px] font-semibold text-[var(--ink-primary)]">
            {item.rawInput}
          </span>
        </div>
      </div>

      {hasNormalizedCollision && (
        <p className="mt-1 text-[10px] leading-snug text-amber-950">
          Resolves to canonical ID{" "}
          <span className="font-mono font-semibold">{canonicalKey}</span>, which
          collides with another row in this batch.
        </p>
      )}
    </div>
  );
}

function ExpandedBreakdown({ item }: { item: ParsedIdentifier }) {
  if (item.entityKind === "LLP") {
    return (
      <div className="animate-slide-up rounded-lg border border-[var(--brand-border)] bg-[var(--bg-surface)] p-3.5 text-xs">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
          LLPIN Structure Breakdown
        </p>
        <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
            <span className="text-[10px] font-medium uppercase text-[var(--ink-muted)]">
              Normalized LLPIN
            </span>
            <p className="mt-1 font-mono text-sm font-bold text-[var(--brand-primary)]">
              {item.normalized}
            </p>
          </div>
          <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
            <span className="text-[10px] font-medium uppercase text-[var(--ink-muted)]">
              Serial Number
            </span>
            <p className="mt-1 font-mono text-sm font-semibold text-[var(--ink-primary)]">
              {item.registrationNumber ?? "Invalid"}
            </p>
          </div>
          <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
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
    );
  }

  if (!item.segments) {
    return (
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
    );
  }

  return (
    <div className="animate-slide-up rounded-lg border border-[var(--brand-border)] bg-[var(--bg-surface)] p-3.5 text-xs shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
          Full 6-Segment MCA21 Inspection
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {item.companyAge !== null && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#C7D7FE] bg-[#EEF4FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
              <Calendar className="h-3 w-3" />
              {item.companyAge === 0
                ? "Incorporated this year"
                : `${item.companyAge} ${item.companyAge === 1 ? "year" : "years"} old`}
            </span>
          )}
          {item.industrySector && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-primary)]">
              <Factory className="h-3 w-3 text-[var(--brand-primary)]" />
              {item.industrySector}
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-md border border-[#B9D8E0] bg-[#EAF3F5]/45 p-2.5">
          <span className="font-mono text-xs font-bold text-[#0F4C5C]">
            {item.segments.listingCode}
          </span>
          <p className="mt-1 text-[10px] font-semibold uppercase text-[var(--ink-muted)]">
            1. Listing
          </p>
          <p className="mt-0.5 font-medium text-[var(--ink-primary)]">
            {item.listingStatus}
          </p>
        </div>

        <div className="rounded-md border border-[#D0D5DD] bg-[#F3F4F6]/60 p-2.5">
          <span className="font-mono text-xs font-bold text-[#344054]">
            {item.segments.nicCode}
          </span>
          <p className="mt-1 text-[10px] font-semibold uppercase text-[var(--ink-muted)]">
            2. NIC Code
          </p>
          <p className="mt-0.5 font-medium text-[var(--ink-primary)]">
            {item.industryDivision
              ? `Div. ${item.industryDivision}`
              : "Invalid NIC"}
          </p>
        </div>

        <div className="rounded-md border border-[#F9DBAF] bg-[#FEF6EE]/60 p-2.5">
          <span className="font-mono text-xs font-bold text-[#93370D]">
            {item.segments.stateCode}
          </span>
          <p className="mt-1 text-[10px] font-semibold uppercase text-[var(--ink-muted)]">
            3. ROC State
          </p>
          <p className="mt-0.5 flex items-center gap-1 font-medium text-[var(--ink-primary)]">
            <MapPin className="h-3 w-3 shrink-0 text-[#93370D]" />
            <span className="truncate">{item.stateName ?? "Invalid code"}</span>
          </p>
        </div>

        <div className="rounded-md border border-[#C7D7FE] bg-[#EEF4FF]/60 p-2.5">
          <span className="font-mono text-xs font-bold text-[#1D4ED8]">
            {item.segments.year}
          </span>
          <p className="mt-1 text-[10px] font-semibold uppercase text-[var(--ink-muted)]">
            4. Inc. Year
          </p>
          <p className="mt-0.5 font-medium text-[var(--ink-primary)]">
            {item.incorporationYear ?? "Invalid year"}
          </p>
        </div>

        <div className="rounded-md border border-[#ABEFC6] bg-[#ECFDF3]/60 p-2.5">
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

        <div className="rounded-md border border-[#D9D6FE] bg-[#F4F3FF]/60 p-2.5">
          <span className="font-mono text-xs font-bold text-[#4A1FB8]">
            {item.segments.registrationNumber}
          </span>
          <p className="mt-1 text-[10px] font-semibold uppercase text-[var(--ink-muted)]">
            6. ROC Serial
          </p>
          <p className="mt-0.5 font-mono font-medium text-[var(--ink-primary)]">
            #{item.registrationNumber ?? "Invalid"}
          </p>
        </div>
      </div>
    </div>
  );
}

export function ResultsView({
  items,
  totalCount,
  searchQuery,
  onSearchChange,
  activeFilter,
  onResetFilters,
  onExportCsv,
  onApplyFix,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onCopySummary,
  subFilter: controlledSubFilter,
  onSubFilterChange,
}: ResultsViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [internalSubFilter, setInternalSubFilter] =
    useState<SubFilterKey>("none");
  const [copiedSummary, setCopiedSummary] = useState(false);

  const subFilter = controlledSubFilter ?? internalSubFilter;
  const updateSubFilter = (next: SubFilterKey) => {
    if (onSubFilterChange) {
      onSubFilterChange(next);
    } else {
      setInternalSubFilter(next);
    }
  };

  const itemsByLine = useMemo(() => {
    const map = new Map<number, ParsedIdentifier>();
    for (const item of items) {
      map.set(item.lineNumber, item);
    }
    return map;
  }, [items]);

  const fixableCount = useMemo(
    () => items.filter((item) => Boolean(item.suggestedFix)).length,
    [items]
  );

  const duplicateCount = useMemo(
    () =>
      items.filter(
        (item) => item.isDuplicate || Boolean(item.collision?.normalizedCollision)
      ).length,
    [items]
  );

  const displayedItems = useMemo(() => {
    if (subFilter === "fixable") {
      return items.filter((item) => Boolean(item.suggestedFix));
    }
    if (subFilter === "duplicates") {
      return items.filter(
        (item) => item.isDuplicate || Boolean(item.collision?.normalizedCollision)
      );
    }
    return items;
  }, [items, subFilter]);

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handleCopySummaryClick = () => {
    if (onCopySummary) {
      onCopySummary();
    } else if (typeof navigator !== "undefined" && navigator.clipboard) {
      const valid = items.filter((i) => i.isValid).length;
      const invalid = items.length - valid;
      const dupes = items.filter((i) => i.isDuplicate).length;
      const snapshot = [
        `FileSure MCA21 Audit Snapshot`,
        `Total: ${totalCount} | Valid: ${valid} | Invalid: ${invalid} | Duplicates: ${dupes}`,
      ].join("\n");
      void navigator.clipboard.writeText(snapshot);
    }
    setCopiedSummary(true);
    window.setTimeout(() => setCopiedSummary(false), 1800);
  };

  const handleResetAll = () => {
    updateSubFilter("none");
    onResetFilters();
  };

  if (totalCount === 0) {
    return (
      <section className="card-elevated mt-6 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/90 px-6 py-10 text-center">
        <p className="text-sm font-semibold text-[var(--ink-primary)]">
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
      </section>
    );
  }

  const hasActiveFilters =
    activeFilter !== "all" ||
    subFilter !== "none" ||
    searchQuery.trim().length > 0;

  return (
    <section
      aria-label="Decoded results"
      className="card-elevated mt-4 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
    >
      {/* Toolbar: Search + Quick Pills + Undo/Redo + Copy Summary + CSV Export */}
      <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by CIN, state, sector, year, or error..."
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/15"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
            <span className="text-xs text-[var(--ink-secondary)] tabular-nums">
              Showing{" "}
              <strong className="text-[var(--ink-primary)]">
                {displayedItems.length}
              </strong>{" "}
              of {totalCount}
            </span>

            {(onUndo || onRedo) && (
              <div className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5">
                <button
                  type="button"
                  onClick={onUndo}
                  disabled={!canUndo}
                  title="Undo last auto-fix"
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span>Undo</span>
                </button>
                <button
                  type="button"
                  onClick={onRedo}
                  disabled={!canRedo}
                  title="Redo auto-fix"
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  <Redo2 className="h-3.5 w-3.5" />
                  <span>Redo</span>
                </button>
              </div>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopySummaryClick}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] cursor-pointer"
            >
              {copiedSummary ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--valid-text)]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Summary</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onExportCsv}
              disabled={displayedItems.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--brand-hover)] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Sub-filter Chips: Auto-Fixable & Duplicates */}
        {(fixableCount > 0 || duplicateCount > 0 || subFilter !== "none") && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="text-[11px] font-medium text-[var(--ink-muted)]">
              Quick focus:
            </span>
            <button
              type="button"
              onClick={() =>
                updateSubFilter(subFilter === "fixable" ? "none" : "fixable")
              }
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                subFilter === "fixable"
                  ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white"
                  : "border-[var(--brand-border)] bg-[var(--brand-soft)] text-[var(--brand-primary)] hover:bg-[#DCECEF]"
              }`}
            >
              <Wand2 className="h-3 w-3" />
              <span>Auto-Fixable ({fixableCount})</span>
            </button>

            <button
              type="button"
              onClick={() =>
                updateSubFilter(
                  subFilter === "duplicates" ? "none" : "duplicates"
                )
              }
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                subFilter === "duplicates"
                  ? "border-amber-700 bg-amber-700 text-white"
                  : "border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn-text)] hover:brightness-95"
              }`}
            >
              <Layers className="h-3 w-3" />
              <span>Duplicates ({duplicateCount})</span>
            </button>
          </div>
        )}
      </div>

      {/* Empty Search / Filter Match */}
      {displayedItems.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-medium text-[var(--ink-primary)]">
            No matching rows found
          </p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Try clearing your search text or switching back to &ldquo;All
            Lines&rdquo;.
          </p>
          <button
            type="button"
            onClick={handleResetAll}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-primary)] hover:bg-[#DCECEF] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Show all {totalCount} rows</span>
          </button>
        </div>
      ) : (
        <>
          {/* DESKTOP & TABLET LEDGER TABLE (md and above) */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/80 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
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
                {displayedItems.map((item) => {
                  const isExpanded = expandedId === item.id;
                  const firstOccurrence =
                    item.duplicateOfLine !== null
                      ? itemsByLine.get(item.duplicateOfLine)
                      : undefined;

                  return (
                    <Fragment key={item.id}>
                      <tr
                        onClick={() => toggleExpand(item.id)}
                        className={`align-top transition-colors cursor-pointer ${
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
                              <DuplicateCollisionInspector
                                item={item}
                                firstOccurrence={firstOccurrence}
                              />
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

                              <DuplicateCollisionInspector
                                item={item}
                                firstOccurrence={firstOccurrence}
                              />

                              {item.suggestedFix && (
                                <>
                                  <CharacterDiffPreview
                                    before={item.normalized}
                                    after={item.suggestedFix.value}
                                    reason={item.suggestedFix.reason}
                                  />
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onApplyFix(
                                        item.lineNumber,
                                        item.suggestedFix!.value,
                                        item.suggestedFix!.reason
                                      );
                                    }}
                                    className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-[var(--brand-border)] bg-[var(--brand-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-primary)] transition-colors hover:bg-[#0F4C5C] hover:text-white cursor-pointer"
                                  >
                                    <Wand2 className="h-3 w-3" />
                                    <span>
                                      Auto-fix ({item.suggestedFix.reason})
                                    </span>
                                  </button>
                                </>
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
                            <ExpandedBreakdown item={item} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* MOBILE STACKED CARDS (below md — zero horizontal overflow) */}
          <div className="divide-y divide-[var(--border-hairline)] md:hidden">
            {displayedItems.map((item) => {
              const isExpanded = expandedId === item.id;
              const firstOccurrence =
                item.duplicateOfLine !== null
                  ? itemsByLine.get(item.duplicateOfLine)
                  : undefined;

              return (
                <article
                  key={item.id}
                  className={`p-4 ${
                    item.isValid
                      ? "bg-[var(--bg-surface)]"
                      : "bg-[var(--invalid-bg)]/25"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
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

                  <DuplicateCollisionInspector
                    item={item}
                    firstOccurrence={firstOccurrence}
                  />

                  {!item.isValid && item.issues.length > 0 && (
                    <div className="mt-2.5 rounded-lg border border-[var(--invalid-border)] bg-[var(--invalid-bg)] p-2.5 text-xs text-[var(--invalid-text)]">
                      <ul className="space-y-1">
                        {item.issues.map((issue, idx) => (
                          <li key={idx}>• {issue.message}</li>
                        ))}
                      </ul>

                      {item.suggestedFix && (
                        <>
                          <CharacterDiffPreview
                            before={item.normalized}
                            after={item.suggestedFix.value}
                            reason={item.suggestedFix.reason}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onApplyFix(
                                item.lineNumber,
                                item.suggestedFix!.value,
                                item.suggestedFix!.reason
                              )
                            }
                            className="mt-2.5 inline-flex items-center gap-1.5 rounded-md border border-[var(--brand-border)] bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                          >
                            <Wand2 className="h-3.5 w-3.5" />
                            <span>Auto-fix ({item.suggestedFix.reason})</span>
                          </button>
                        </>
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
                    <div>
                      <dt className="text-[11px] text-[var(--ink-muted)]">
                        Entity
                      </dt>
                      <dd className="mt-0.5 font-medium text-[var(--ink-primary)]">
                        {item.entityKind}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[var(--ink-muted)]">
                        Listing
                      </dt>
                      <dd className="mt-0.5 font-medium text-[var(--ink-primary)]">
                        {item.listingStatus}
                      </dd>
                    </div>
                    <div>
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
                    <div>
                      <dt className="text-[11px] text-[var(--ink-muted)]">
                        Inc. Year
                      </dt>
                      <dd className="mt-0.5 font-mono font-medium text-[var(--ink-primary)] tabular-nums">
                        {item.incorporationYear ??
                          (item.entityKind === "LLP" ? "Not in LLPIN" : "—")}
                      </dd>
                    </div>
                    <div className="col-span-2">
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
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-primary)] cursor-pointer"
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
                      <ExpandedBreakdown item={item} />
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