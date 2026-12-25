"use client";

import { useMemo, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Header } from "@/components/Header";
import { BatchInputPanel } from "@/components/BatchInputPanel";
import { BatchHealthCard } from "@/components/BatchHealthCard";
import { SummaryStatsBar } from "@/components/SummaryStatsBar";
import { ResultsView, type SubFilterKey } from "@/components/ResultsView";
import { SAMPLE_BATCH_TEXT } from "@/lib/mca/samples";
import { parseBatchInput, summarizeBatch } from "@/lib/mca/parser";
import type { FilterKey } from "@/lib/mca/types";

interface AppliedFixMeta {
  value: string;
  reason: string;
}

interface HistoryEntry {
  rawInput: string;
  label: string;
  appliedFixes: Record<number, AppliedFixMeta>;
}

export default function HomePage() {
  const [rawInput, setRawInput] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterKey>("all");
  const [subFilter, setSubFilter] = useState<SubFilterKey>("none");
  const [searchQuery, setSearchQuery] = useState("");
  const [appliedFixesByLine, setAppliedFixesByLine] = useState<
    Record<number, AppliedFixMeta>
  >({});
  const [undoStack, setUndoStack] = useState<HistoryEntry[]>([]);
  const [redoStack, setRedoStack] = useState<HistoryEntry[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  const parsedItems = useMemo(() => parseBatchInput(rawInput), [rawInput]);
  const summary = useMemo(() => summarizeBatch(parsedItems), [parsedItems]);

  const hasOversizedLine = useMemo(
    () => parsedItems.some((item) => item.rawInput.length > 35),
    [parsedItems]
  );

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return parsedItems.filter((item) => {
      if (activeFilter === "valid" && !item.isValid) return false;
      if (activeFilter === "invalid" && item.isValid) return false;
      if (activeFilter === "company" && item.entityKind !== "Company")
        return false;
      if (activeFilter === "llp" && item.entityKind !== "LLP") return false;

      if (!query) return true;

      const haystack = [
        item.rawInput,
        item.normalized,
        item.entityKind,
        item.listingStatus,
        item.stateName ?? "",
        item.stateCode ?? "",
        item.incorporationYear?.toString() ?? "",
        item.companyTypeLabel ?? "",
        item.companyTypeCode ?? "",
        item.industrySector ?? "",
        item.notice ?? "",
        ...item.issues.map((i) => i.message),
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [parsedItems, activeFilter, searchQuery]);

  const exportedItems = useMemo(() => {
    if (subFilter === "fixable") {
      return filteredItems.filter((item) => Boolean(item.suggestedFix));
    }
    if (subFilter === "duplicates") {
      return filteredItems.filter((item) => item.isDuplicate);
    }
    return filteredItems;
  }, [filteredItems, subFilter]);

  const handleQuickAdd = (identifier: string) => {
    setRawInput((prev) =>
      prev.trim().length === 0 ? identifier : `${prev.trimEnd()}\n${identifier}`
    );
  };

  const handleClear = () => {
    setRawInput("");
    setActiveFilter("all");
    setSubFilter("none");
    setSearchQuery("");
    setAppliedFixesByLine({});
    setUndoStack([]);
    setRedoStack([]);
  };

  const handleApplyFix = (
    lineNumber: number,
    fixedValue: string,
    reason: string
  ) => {
    const lines = rawInput.split(/\r?\n/);
    if (lineNumber >= 1 && lineNumber <= lines.length) {
      const label = `Line #${lineNumber} (${reason})`;
      setUndoStack((prev) => [
        ...prev.slice(-29),
        { rawInput, label, appliedFixes: appliedFixesByLine },
      ]);
      setRedoStack([]);
      lines[lineNumber - 1] = fixedValue;
      setRawInput(lines.join("\n"));
      setAppliedFixesByLine((prev) => ({
        ...prev,
        [lineNumber]: { value: fixedValue, reason },
      }));
      showToast(`Line #${lineNumber} auto-fixed (${reason})`);
    }
  };

  const handleFixAll = () => {
    const fixableItems = parsedItems.filter((item) => item.suggestedFix);
    if (fixableItems.length === 0) return;

    const lines = rawInput.split(/\r?\n/);
    const nextApplied: Record<number, AppliedFixMeta> = {
      ...appliedFixesByLine,
    };

    for (const item of fixableItems) {
      if (
        item.suggestedFix &&
        item.lineNumber >= 1 &&
        item.lineNumber <= lines.length
      ) {
        lines[item.lineNumber - 1] = item.suggestedFix.value;
        nextApplied[item.lineNumber] = {
          value: item.suggestedFix.value,
          reason: item.suggestedFix.reason,
        };
      }
    }

    const count = fixableItems.length;
    setUndoStack((prev) => [
      ...prev.slice(-29),
      { rawInput, label: `Bulk fix (${count})`, appliedFixes: appliedFixesByLine },
    ]);
    setRedoStack([]);
    setRawInput(lines.join("\n"));
    setAppliedFixesByLine(nextApplied);
    showToast(
      `Auto-fixed ${count} ${count === 1 ? "identifier" : "identifiers"}`
    );
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [
      ...prev.slice(-29),
      { rawInput, label: last.label, appliedFixes: appliedFixesByLine },
    ]);
    setRawInput(last.rawInput);
    setAppliedFixesByLine(last.appliedFixes);
    showToast(`Undid ${last.label}`);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [
      ...prev.slice(-29),
      { rawInput, label: next.label, appliedFixes: appliedFixesByLine },
    ]);
    setRawInput(next.rawInput);
    setAppliedFixesByLine(next.appliedFixes);
    showToast(`Redid ${next.label}`);
  };

  const handleCopySummary = () => {
    const reasonCounts = new Map<string, number>();
    for (const item of exportedItems) {
      if (item.isValid) continue;
      for (const issue of item.issues) {
        reasonCounts.set(issue.segment, (reasonCounts.get(issue.segment) ?? 0) + 1);
      }
    }
    const topReasons = Array.from(reasonCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([seg, count]) => `${seg} (${count})`)
      .join(", ");

    const scopeLabel =
      subFilter === "fixable"
        ? "Auto-Fixable"
        : subFilter === "duplicates"
          ? "Duplicates"
          : activeFilter === "all"
            ? "All Lines"
            : activeFilter;

    const totalScope = exportedItems.length;
    const validScope = exportedItems.filter((i) => i.isValid).length;
    const invalidScope = totalScope - validScope;
    const dupesScope = exportedItems.filter((i) => i.isDuplicate).length;
    const fixableScope = exportedItems.filter((i) => Boolean(i.suggestedFix)).length;
    const companiesScope = exportedItems.filter((i) => i.entityKind === "Company").length;
    const llpsScope = exportedItems.filter((i) => i.entityKind === "LLP").length;

    const healthPct =
      totalScope > 0 ? Math.round((validScope / totalScope) * 100) : 0;

    const snapshot = [
      `FileSure MCA21 Audit Snapshot (${scopeLabel})`,
      `Health: ${healthPct}% (${validScope}/${totalScope} valid)`,
      `Companies: ${companiesScope} | LLPs: ${llpsScope} | Issues: ${invalidScope} | Fixable: ${fixableScope} | Duplicates: ${dupesScope}`,
      topReasons ? `Top Issues: ${topReasons}` : `Top Issues: None`,
    ].join("\n");

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(snapshot);
    }
    showToast(`Audit summary copied (${scopeLabel})`);
  };

  const handleInspectDuplicates = () => {
    setActiveFilter("all");
    setSubFilter("duplicates");
  };

  const handleExportCsv = () => {
    const headers = [
      "Line",
      "Input",
      "Normalized",
      "Status",
      "Entity",
      "Listing",
      "State",
      "Incorporation Year",
      "Company Age (Years)",
      "Company Type",
      "NIC Sector",
      "Duplicate",
      "Suggested Fix",
      "Fix Reason",
      "Fix Applied",
      "Issues / Notes",
    ];

    const sanitizeCsvCell = (val: string) => {
      const neutralized = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
      return `"${neutralized.replace(/"/g, '""')}"`;
    };

    const rows = exportedItems.map((item) => {
      const appliedEntry = appliedFixesByLine[item.lineNumber];
      const suggestedValue = item.suggestedFix?.value ?? appliedEntry?.value ?? "";
      const suggestedReason =
        item.suggestedFix?.reason ?? appliedEntry?.reason ?? "";

      let fixApplied = "";
      if (appliedEntry) {
        fixApplied = item.normalized === appliedEntry.value ? "Yes" : "No";
      } else if (item.suggestedFix) {
        fixApplied = "No";
      }

      return [
        String(item.lineNumber),
        item.rawInput,
        item.normalized,
        item.isValid ? "Valid" : "Invalid",
        item.entityKind,
        item.listingStatus,
        item.stateName ?? (item.entityKind === "LLP" ? "Not in LLPIN" : ""),
        item.incorporationYear
          ? String(item.incorporationYear)
          : item.entityKind === "LLP"
            ? "Not in LLPIN"
            : "",
        item.companyAge !== null ? String(item.companyAge) : "",
        item.companyTypeLabel ?? "",
        item.industrySector ?? "",
        item.isDuplicate && item.duplicateOfLine
          ? `Duplicate of line ${item.duplicateOfLine}`
          : "",
        suggestedValue,
        suggestedReason,
        fixApplied,
        item.issues.length > 0
          ? item.issues.map((i) => i.message).join("; ")
          : item.notice ?? "",
      ];
    });

    const csvContent = [headers, ...rows]
      .map((row) => row.map(sanitizeCsvCell).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "cin-llpin-decoded.csv";
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${exportedItems.length} rows to CSV`);
  };

  return (
    <div className="min-h-screen bg-ledger-canvas text-[var(--ink-primary)]">
      <Header />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {/* 65/35 Responsive Top Workspace */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <BatchInputPanel
              value={rawInput}
              onChange={setRawInput}
              onLoadSample={() => {
                setRawInput(SAMPLE_BATCH_TEXT);
                setAppliedFixesByLine({});
                setUndoStack([]);
                setRedoStack([]);
                showToast("Loaded 11 sample CINs & LLPINs");
              }}
              onClear={handleClear}
              onFileImported={(fileName, count) =>
                showToast(`Imported ${count} rows from ${fileName}`)
              }
              nonEmptyLineCount={summary.total}
              hasOversizedLine={hasOversizedLine}
            />
          </div>

          <div className="lg:col-span-4">
            <BatchHealthCard
              summary={summary}
              items={parsedItems}
              onQuickAdd={handleQuickAdd}
              onFixAll={handleFixAll}
              onInspectDuplicates={handleInspectDuplicates}
            />
          </div>
        </div>

        {/* Clickable KPI Filter Cards */}
        <SummaryStatsBar
          summary={summary}
          activeFilter={activeFilter}
          onFilterChange={(next) => {
            setSubFilter("none");
            setActiveFilter(next);
          }}
        />

        {/* Responsive Ledger Table (Desktop) & Stacked Cards (Mobile) */}
        <ResultsView
          items={filteredItems}
          totalCount={summary.total}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          activeFilter={activeFilter}
          onResetFilters={() => {
            setActiveFilter("all");
            setSubFilter("none");
            setSearchQuery("");
          }}
          onExportCsv={handleExportCsv}
          onApplyFix={handleApplyFix}
          canUndo={undoStack.length > 0}
          canRedo={redoStack.length > 0}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onCopySummary={handleCopySummary}
          subFilter={subFilter}
          onSubFilterChange={setSubFilter}
        />
      </main>

      {/* Bottom-Right Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="animate-slide-up fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-teal-400/30 bg-[#0B2B36] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-300" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}