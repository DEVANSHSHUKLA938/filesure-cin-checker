"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import type { ParsedIdentifier } from "@/lib/mca/types";

interface CinSegmentBadgeProps {
  item: ParsedIdentifier;
}

export function CinSegmentBadge({ item }: CinSegmentBadgeProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(item.normalized || item.rawInput);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

  const displayRaw =
    item.rawInput.length > 36
      ? `${item.rawInput.slice(0, 32)}… (${item.rawInput.length} chars)`
      : item.rawInput;

  return (
    <div className="flex items-start gap-2">
      <div className="min-w-0 flex-1">
        {item.segments ? (
          <div
            className="inline-flex flex-wrap md:flex-nowrap items-center gap-0.5 whitespace-nowrap rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-1.5 py-1 font-mono text-xs font-semibold tabular-nums"
            aria-label={item.normalized}
          >
            <span
              title={`Listing: ${item.segments.listingCode} (${item.listingStatus})`}
              className="rounded px-1 py-0.5 bg-[#EAF3F5] text-[#0F4C5C]"
            >
              {item.segments.listingCode}
            </span>
            <span
              title={`NIC Code: ${item.segments.nicCode}`}
              className="rounded px-1 py-0.5 bg-[#F3F4F6] text-[#344054]"
            >
              {item.segments.nicCode}
            </span>
            <span
              title={`State: ${item.stateName ?? item.segments.stateCode}`}
              className="rounded px-1 py-0.5 bg-[#FEF6EE] text-[#93370D]"
            >
              {item.segments.stateCode}
            </span>
            <span
              title={`Incorporation Year: ${item.segments.year}`}
              className="rounded px-1 py-0.5 bg-[#EEF4FF] text-[#1D4ED8]"
            >
              {item.segments.year}
            </span>
            <span
              title={`Company Type: ${item.companyTypeLabel ?? item.segments.companyTypeCode}`}
              className="rounded px-1 py-0.5 bg-[#ECFDF3] text-[#14532D]"
            >
              {item.segments.companyTypeCode}
            </span>
            <span
              title={`ROC Reg. No.: ${item.segments.registrationNumber}`}
              className="rounded px-1 py-0.5 bg-[#F4F3FF] text-[#4A1FB8]"
            >
              {item.segments.registrationNumber}
            </span>
          </div>
        ) : item.entityKind === "LLP" && item.isValid ? (
          <div className="inline-flex items-center gap-1.5 rounded-md border border-[var(--brand-border)] bg-[var(--brand-soft)] px-2 py-1 font-mono text-xs font-semibold text-[var(--brand-primary)] tabular-nums">
            <span>{item.normalized}</span>
          </div>
        ) : (
          <code className="inline-block max-w-full break-all rounded-md border border-[var(--invalid-border)] bg-[var(--invalid-bg)] px-2 py-1 font-mono text-xs font-medium text-[var(--invalid-text)]">
            {displayRaw}
          </code>
        )}

        {item.isDuplicate && item.duplicateOfLine && (
          <span className="mt-1 inline-block rounded bg-[var(--warn-bg)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--warn-text)] border border-[var(--warn-border)]">
            Duplicate of line #{item.duplicateOfLine}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={handleCopy}
        title="Copy identifier"
        aria-label={`Copy ${item.normalized || item.rawInput}`}
        className="mt-0.5 shrink-0 rounded p-1 text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] cursor-pointer"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-[var(--valid-text)]" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  );
}