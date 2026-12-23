"use client";

import { useMemo, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Header } from "@/components/Header";
import { BatchInputPanel } from "@/components/BatchInputPanel";
import { BatchHealthCard } from "@/components/BatchHealthCard";
import { SummaryStatsBar } from "@/components/SummaryStatsBar";
import { ResultsView } from "@/components/ResultsView";
import { SAMPLE_BATCH_TEXT } from "@/lib/mca/samples";
import { parseBatchInput, summarizeBatch } from "@/lib/mca/parser";
import type { FilterKey } from "@/lib/mca/types";

export default function HomePage() {
  const [rawInput, setRawInput] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterKey>("all");
  const [searchQuery, setSearchQuery] = useState("");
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

  const handleQuickAdd = (identifier: string) => {
    setRawInput((prev) =>
      prev.trim().length === 0 ? identifier : `${prev.trimEnd()}\n${identifier}`
    );
  };

  const handleClear = () => {
    setRawInput("");
    setActiveFilter("all");
    setSearchQuery("");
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
      "Issues / Notes",
    ];

    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;

    const rows = filteredItems.map((item) => [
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
      item.issues.length > 0
        ? item.issues.map((i) => i.message).join("; ")
        : item.notice ?? "",
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "cin-llpin-decoded.csv";
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredItems.length} rows to CSV`);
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
            />
          </div>
        </div>

        {/* Clickable KPI Filter Cards */}
        <SummaryStatsBar
          summary={summary}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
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
            setSearchQuery("");
          }}
          onExportCsv={handleExportCsv}
          onApplyFix={handleApplyFix}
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