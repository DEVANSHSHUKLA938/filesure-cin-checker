"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  ClipboardList,
  Loader2,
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

const IMPORT_CHUNK_SIZE = 2000;

function extractIdentifiersFromText(raw: string, isCsv: boolean): string[] {
  const cleanedRaw = raw.replace(/^\uFEFF/, "");
  const rawLines = cleanedRaw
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

    // Skip obvious CSV header row (e.g. "CIN,Company Name")
    if (
      idx === 0 &&
      /^(cin|llpin|cin\/llpin|identifier|registration|sr|s\.?no)/i.test(
        cells[0]
      ) &&
      cells[0].length < 18
    ) {
      return;
    }

    // Prefer a cell that looks like a CIN or LLPIN; otherwise fall back to first column
    const matchedCell =
      cells.find((c) => /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/i.test(c)) ??
      cells.find((c) => /^[A-Z]{3}-?\d{4}$/i.test(c)) ??
      cells[0];

    if (matchedCell) extracted.push(matchedCell);
  });

  return extracted;
}

async function extractIdentifiersChunked(
  raw: string,
  isCsv: boolean,
  onProgress?: (pct: number) => void
): Promise<string[]> {
  const cleanedRaw = raw.replace(/^\uFEFF/, "");
  const rawLines = cleanedRaw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (rawLines.length <= IMPORT_CHUNK_SIZE) {
    onProgress?.(100);
    return extractIdentifiersFromText(raw, isCsv);
  }

  const extracted: string[] = [];
  const total = rawLines.length;

  for (let start = 0; start < total; start += IMPORT_CHUNK_SIZE) {
    const chunk = rawLines.slice(start, start + IMPORT_CHUNK_SIZE);
    const chunkText = chunk.join("\n");
    const chunkExtracted = extractIdentifiersFromText(
      chunkText,
      isCsv && start === 0
    );
    extracted.push(...chunkExtracted);

    const pct = Math.min(
      100,
      Math.round(((start + chunk.length) / total) * 100)
    );
    onProgress?.(pct);

    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, 0);
    });
  }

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
  const [isDragging, setIsDragging] = useState(false);
  const [importProgress, setImportProgress] = useState<number | null>(null);

  const isHeavyBatch = nonEmptyLineCount > 15000;
  const isLargeBatch = nonEmptyLineCount > 5000 && !isHeavyBatch;

  const handleFile = async (file: File) => {
    const isCsv = file.name.toLowerCase().endsWith(".csv");
    setImportProgress(0);

    try {
      const text = await file.text();
      const lines = await extractIdentifiersChunked(text, isCsv, (pct) => {
        setImportProgress(pct);
      });

      if (lines.length === 0) return;
      onChange(lines.join("\n"));
      onFileImported?.(file.name, lines.length);
    } finally {
      window.setTimeout(() => {
        setImportProgress(null);
      }, 350);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  return (
    <section
      aria-label="Batch identifier input"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`card-elevated relative h-full rounded-xl border bg-[var(--bg-surface)] p-4 transition-all sm:p-5 ${
        isDragging
          ? "border-[var(--brand-primary)] ring-2 ring-[var(--brand-primary)]/20"
          : "border-[var(--border-hairline)]"
      }`}
    >
      {isDragging && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center rounded-xl bg-[var(--brand-soft)]/95 backdrop-blur-xs">
          <Upload className="h-7 w-7 text-[var(--brand-primary)]" />
          <p className="mt-2 text-sm font-semibold text-[var(--brand-primary)]">
            Drop your .csv or .txt file here
          </p>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            CIN and LLPIN columns are extracted automatically
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <label
            htmlFor="cin-batch-input"
            className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]"
          >
            <ClipboardList className="h-4 w-4 text-[var(--brand-primary)]" />
            <span>Paste CINs or LLPINs (one per line)</span>
          </label>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Paste from Excel, type directly, or drop a{" "}
            <span className="font-medium text-[var(--ink-primary)]">
              .csv / .txt
            </span>{" "}
            file. Quotes and trailing commas are cleaned automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            disabled={importProgress !== null}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--brand-primary)] hover:bg-[var(--bg-canvas)] disabled:opacity-60 cursor-pointer"
          >
            {importProgress !== null ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--brand-primary)]" />
                <span>Importing {importProgress}%</span>
              </>
            ) : (
              <>
                <Upload className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                <span>Upload CSV/TXT</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-primary)] transition-colors hover:bg-[#DCECEF] cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Load sample batch</span>
          </button>

          <button
            type="button"
            onClick={onClear}
            disabled={value.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <div className="mt-3.5">
        <textarea
          id="cin-batch-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={6}
          spellCheck={false}
          autoCapitalize="characters"
          placeholder={`L17110MH1973PLC019786\nU62013MH2023PTC411571\nAAA-1234`}
          className="w-full resize-y rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-3 font-mono text-sm leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 focus:border-[var(--brand-primary)] focus:bg-[var(--bg-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/15"
        />
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-medium text-[var(--ink-secondary)] tabular-nums">
            {nonEmptyLineCount === 0
              ? "Waiting for input"
              : `${nonEmptyLineCount} ${nonEmptyLineCount === 1 ? "line" : "lines"} detected`}
          </span>
          <span className="hidden text-[var(--border-strong)] sm:inline">|</span>
          <span className="text-[11px]">
            100% browser-side processing — your list never leaves this device.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {importProgress !== null && (
            <div className="inline-flex items-center gap-1.5 rounded-md border border-[var(--brand-border)] bg-[var(--brand-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--brand-primary)] tabular-nums">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Chunked import: {importProgress}%</span>
            </div>
          )}
          {isHeavyBatch && (
            <div className="inline-flex items-center gap-1.5 rounded-md border border-[var(--warn-border)] bg-[var(--warn-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--warn-text)]">
              <AlertTriangle className="h-3 w-3 shrink-0" />
              <span>15k+ line batch — browser parsing may lag</span>
            </div>
          )}
          {isLargeBatch && (
            <div className="inline-flex items-center gap-1.5 rounded-md border border-[var(--warn-border)] bg-[var(--warn-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--warn-text)]">
              <AlertTriangle className="h-3 w-3 shrink-0" />
              <span>Large batch (5k+ lines) — split if slow</span>
            </div>
          )}
          {hasOversizedLine && (
            <div className="inline-flex items-center gap-1.5 rounded-md border border-[var(--warn-border)] bg-[var(--warn-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--warn-text)]">
              <AlertTriangle className="h-3 w-3 shrink-0" />
              <span>Long line detected — paste one ID per line</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}