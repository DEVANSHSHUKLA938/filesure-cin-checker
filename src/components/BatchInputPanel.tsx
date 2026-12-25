"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  ClipboardList,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";

interface BatchInputPanelProps {
  value: string;
  onChange: (nextValue: string) => void;
  onLoadSample: () => void;
  onClear: () => void;
  onFileImported?: (fileName: string, lineCount: number) => void;
  nonEmptyLineCount: number;
  hasOversizedLine: boolean;
}

function extractIdentifiersFromText(raw: string, isCsv: boolean): string[] {
  const rawLines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (!isCsv) return rawLines;

  const extracted: string[] = [];

  rawLines.forEach((line, idx) => {
    const cells = line
      .split(",")
      .map((cell) => cell.replace(/^["'\s]+|["'\s]+$/g, ""))
      .filter(Boolean);

    if (cells.length === 0) return;

    if (
      idx === 0 &&
      /^(cin|llpin|cin\/llpin|identifier|registration|sr|s\.?no)/i.test(
        cells[0]
      ) &&
      cells[0].length < 18
    ) {
      return;
    }

    const matchedCell =
      cells.find((c) => /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/i.test(c)) ??
      cells.find((c) => /^[A-Z]{3}-?\d{4}$/i.test(c)) ??
      cells[0];

    if (matchedCell) extracted.push(matchedCell);
  });

  return extracted;
}

export function BatchInputPanel({
  value,
  onChange,
  onLoadSample,
  onClear,
  onFileImported,
  nonEmptyLineCount,
  hasOversizedLine,
}: BatchInputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = async (file: File) => {
    const isCsv = file.name.toLowerCase().endsWith(".csv");
    const text = await file.text();
    const lines = extractIdentifiersFromText(text, isCsv);

    if (lines.length === 0) return;
    onChange(lines.join("\n"));
    onFileImported?.(file.name, lines.length);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
    e.target.value = "";
  };

  const handleDragEnter = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  return (
    <section
      aria-label="Batch identifier input"
      onDragEnter={handleDragEnter}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`card-elevated relative flex h-full min-w-0 flex-col justify-between rounded-xl border bg-[var(--bg-surface)] p-4 transition-all sm:p-5 ${
        isDragging
          ? "border-[var(--brand-primary)] ring-2 ring-[var(--brand-primary)]/20"
          : "border-[var(--border-hairline)]"
      }`}
    >
      {isDragging && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--brand-primary)] bg-[var(--brand-soft)]/95 p-6 text-center backdrop-blur-xs">
          <Upload className="h-7 w-7 text-[var(--brand-primary)]" />
          <p className="mt-2 text-sm font-semibold text-[var(--brand-primary)]">
            Drop your .csv or .txt file here
          </p>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            CIN and LLPIN columns are extracted automatically
          </p>
        </div>
      )}

      <div>
        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <label
              htmlFor="cin-batch-input"
              className="flex items-center gap-2 text-sm font-semibold tracking-tight text-[var(--ink-primary)]"
            >
              <ClipboardList className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
              <span>Paste CINs or LLPINs (one per line)</span>
            </label>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Paste from Excel, type directly, or drop a{" "}
              <span className="font-semibold text-[var(--ink-primary)]">
                .csv / .txt
              </span>{" "}
              file. Quotes and trailing commas are cleaned automatically.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt,text/csv,text/plain"
              onChange={handleFileChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] shadow-2xs transition-colors hover:border-[var(--brand-primary)] hover:bg-[var(--bg-canvas)]"
            >
              <Upload className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
              <span>Upload CSV/TXT</span>
            </button>

            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-primary)] transition-colors hover:bg-[#DCECEF]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Load sample batch</span>
            </button>

            <button
              type="button"
              onClick={onClear}
              disabled={value.length === 0}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        <div className="mt-4">
          <textarea
            id="cin-batch-input"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            rows={6}
            spellCheck={false}
            autoCapitalize="characters"
            placeholder={`L17110MH1973PLC019786\nU62013MH2023PTC411571\nAAA-1234`}
            className="w-full resize-y rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)]/80 px-4 py-3 font-mono text-sm leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 transition-colors focus:border-[var(--brand-primary)] focus:bg-[var(--bg-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/15"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5 text-xs text-[var(--ink-muted)]">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink-primary)] tabular-nums">
            {nonEmptyLineCount === 0
              ? "0 lines"
              : `${nonEmptyLineCount} ${nonEmptyLineCount === 1 ? "line" : "lines"}`}
          </span>
          <span className="text-[11px]">
            100% browser-side processing — your list never leaves this device.
          </span>
        </div>

        {hasOversizedLine && (
          <div className="inline-flex items-center gap-1.5 rounded-md border border-[var(--warn-border)] bg-[var(--warn-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--warn-text)]">
            <AlertTriangle className="h-3 w-3 shrink-0" />
            <span>Long line detected — paste one ID per line</span>
          </div>
        )}
      </div>
    </section>
  );
}