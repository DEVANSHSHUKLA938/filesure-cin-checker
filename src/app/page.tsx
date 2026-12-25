"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Header } from "@/components/Header";
import { BatchInputPanel } from "@/components/BatchInputPanel";
import { BatchHealthCard } from "@/components/BatchHealthCard";
import { SummaryStatsBar } from "@/components/SummaryStatsBar";
import { ResultsView } from "@/components/ResultsView";
import { SAMPLE_BATCH_TEXT } from "@/lib/mca/samples";
import { parseBatchInput, summarizeBatch } from "@/lib/mca/parser";
import {
  buildSafeCsvContent,
  validateBatchGuardrails,
} from "@/lib/mca/csvExport";
import type { FilterKey } from "@/lib/mca/types";

export default function HomePage() {
  const [rawInput, setRawInput] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterKey>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyFixable, setOnlyFixable] = useState(false);
  const [onlyDuplicates, setOnlyDuplicates] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const guardrail = useMemo(
    () => validateBatchGuardrails(rawInput),
    [rawInput]
  );

  const parsedItems = useMemo(() => {
    if (!guardrail.ok) return [];
    return parseBatchInput(rawInput);
  }, [rawInput, guardrail.ok]);

  const summary = useMemo(() => summarizeBatch(parsedItems), [parsedItems]);

  const hasOversizedLine = useMemo(
    () => parsedItems.some((item) => item.rawInput.length > 35),
    [parsedItems]
  );

  const baseFilteredItems = useMemo(() => {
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

  const visibleItems = useMemo(() => {
    return baseFilteredItems.filter((item) => {
      if (onlyFixable && !item.suggestedFix) return false;
      if (onlyDuplicates && !item.isDuplicate) return false;
      return true;
    });
  }, [baseFilteredItems, onlyFixable, onlyDuplicates]);

  const fixableCount = useMemo(
    () => baseFilteredItems.filter((item) => Boolean(item.suggestedFix)).length,
    [baseFilteredItems]
  );

  const duplicateCount = useMemo(
    () => baseFilteredItems.filter((item) => item.isDuplicate).length,
    [baseFilteredItems]
  );

  const handleQuickAdd = (identifier: string) => {
    setRawInput((prev) =>
      prev.trim().length === 0 ? identifier : `${prev.trimEnd()}\n${identifier}`
    );
  };

  const handleClear = () => {
    setRawInput("");
    setActiveFilter("all");
    setSearchQuery("");
    setOnlyFixable(false);
    setOnlyDuplicates(false);
  };

  const handleResetFilters = () => {
    setActiveFilter("all");
    setSearchQuery("");
    setOnlyFixable(false);
    setOnlyDuplicates(false);
  };

  const handleInspectDuplicates = () => {
    setActiveFilter("all");
    setOnlyFixable(false);
    setOnlyDuplicates(true);
  };

  const handleApplyFix = (
    lineNumber: number,
    fixedValue: string,
    reason: string
  ) => {
    const lines = rawInput.split(/\r?\n/);
    if (lineNumber >= 1 && lineNumber <= lines.length) {
      lines[lineNumber - 1] = fixedValue;
      setRawInput(lines.join("\n"));
      showToast(`Line #${lineNumber} auto-fixed (${reason})`);
    }
  };

  const handleFixAll = () => {
    const fixableItems = parsedItems.filter((item) => item.suggestedFix);
    if (fixableItems.length === 0) return;

    const lines = rawInput.split(/\r?\n/);
    for (const item of fixableItems) {
      if (
        item.suggestedFix &&
        item.lineNumber >= 1 &&
        item.lineNumber <= lines.length
      ) {
        lines[item.lineNumber - 1] = item.suggestedFix.value;
      }
    }

    setRawInput(lines.join("\n"));
    showToast(
      `Auto-fixed ${fixableItems.length} ${fixableItems.length === 1 ? "identifier" : "identifiers"}`
    );
  };

  const handleExportCsv = () => {
    if (visibleItems.length === 0) return;

    const csvContent = buildSafeCsvContent(visibleItems);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "cin-llpin-decoded.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Exported ${visibleItems.length} rows to CSV`);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-ledger-canvas text-[var(--ink-primary)]">
      <Header />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {!guardrail.ok && guardrail.error && (
          <div
            role="alert"
            className="card-elevated mb-5 rounded-xl border border-[var(--invalid-border)] bg-[var(--invalid-bg)] px-4 py-3 text-xs font-medium text-[var(--invalid-text)]"
          >
            {guardrail.error}
          </div>
        )}

        {guardrail.ok && guardrail.warning && (
          <div
            role="status"
            className="card-elevated mb-5 rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] px-4 py-3 text-xs font-medium text-[var(--warn-text)]"
          >
            {guardrail.warning}
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8">
            <BatchInputPanel
              value={rawInput}
              onChange={setRawInput}
              onLoadSample={() => {
                setRawInput(SAMPLE_BATCH_TEXT);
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

          <div className="min-w-0 lg:col-span-4">
            <BatchHealthCard
              summary={summary}
              items={parsedItems}
              onQuickAdd={handleQuickAdd}
              onFixAll={handleFixAll}
              onInspectDuplicates={handleInspectDuplicates}
            />
          </div>
        </div>

        <div className="min-w-0">
          <SummaryStatsBar
            summary={summary}
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
          />
        </div>

        <div className="min-w-0">
          <ResultsView
            items={visibleItems}
            totalCount={summary.total}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            activeFilter={activeFilter}
            onlyFixable={onlyFixable}
            onlyDuplicates={onlyDuplicates}
            fixableCount={fixableCount}
            duplicateCount={duplicateCount}
            onToggleFixable={() => setOnlyFixable((prev) => !prev)}
            onToggleDuplicates={() => setOnlyDuplicates((prev) => !prev)}
            onResetFilters={handleResetFilters}
            onExportCsv={handleExportCsv}
            onApplyFix={handleApplyFix}
          />
        </div>
      </main>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          style={{ backgroundColor: "#0b2b36", color: "#ffffff" }}
          className="animate-slide-up fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2 rounded-xl border border-teal-400/30 px-4 py-2.5 text-xs font-medium shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-300" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}