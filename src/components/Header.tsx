"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  FileSearch2,
  Info,
  Lock,
  Sparkles,
} from "lucide-react";

const CIN_PARTS = [
  {
    code: "L / U",
    chars: "1 char",
    label: "Listing Status",
    detail: "L = Listed on exchange, U = Unlisted",
    tint: "bg-[#EAF3F5] text-[#0F4C5C] border-[#B9D8E0]",
  },
  {
    code: "17110",
    chars: "5 digits",
    label: "NIC Industry",
    detail: "5-digit economic activity code (01–99)",
    tint: "bg-[#F3F4F6] text-[#344054] border-[#D0D5DD]",
  },
  {
    code: "MH",
    chars: "2 letters",
    label: "ROC State",
    detail: "Official MCA state code (e.g. TG, UR, CT)",
    tint: "bg-[#FEF6EE] text-[#93370D] border-[#F9DBAF]",
  },
  {
    code: "1973",
    chars: "4 digits",
    label: "Inc. Year",
    detail: "Year of incorporation (1850–present)",
    tint: "bg-[#EEF4FF] text-[#1D4ED8] border-[#C7D7FE]",
  },
  {
    code: "PLC",
    chars: "3 letters",
    label: "Company Type",
    detail: "PTC, PLC, OPC, GOI, SGC, NPL, FTC, etc.",
    tint: "bg-[#ECFDF3] text-[#14532D] border-[#ABEFC6]",
  },
  {
    code: "019786",
    chars: "6 digits",
    label: "ROC Reg. No.",
    detail: "Unique registration serial number",
    tint: "bg-[#F4F3FF] text-[#4A1FB8] border-[#D9D6FE]",
  },
];

export function Header() {
  const [showGuide, setShowGuide] = useState(false);

  return (
    <header className="bg-header-grid border-b border-white/10 text-white">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-teal-300/25 bg-teal-400/15 text-teal-200 shadow-inner">
              <FileSearch2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                  CIN &amp; LLPIN Checker
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-teal-300/30 bg-teal-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-teal-100">
                  <Sparkles className="h-3 w-3" />
                  MCA21 Engine
                </span>
              </div>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                Instant batch validation, character-level diagnostics, and
                1-click typo auto-fix for Indian companies &amp; LLPs.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-2 text-[11px] font-medium text-slate-300 md:inline-flex">
              <Lock className="h-3.5 w-3.5 text-teal-300" />
              100% Client-Side
            </span>

            <button
              type="button"
              onClick={() => setShowGuide((prev) => !prev)}
              aria-expanded={showGuide}
              className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-xs transition-all hover:border-teal-300/50 hover:bg-white/15 cursor-pointer"
            >
              <Info className="h-3.5 w-3.5 text-teal-300" />
              <span>How CIN &amp; LLPIN work</span>
              {showGuide ? (
                <ChevronUp className="h-3.5 w-3.5 text-teal-200" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-teal-200" />
              )}
            </button>
          </div>
        </div>

        {showGuide && (
          <div className="animate-slide-up mt-5 rounded-xl border border-white/15 bg-[var(--bg-surface)] p-4 text-[var(--ink-primary)] shadow-lg">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
                21-Character CIN Statutory Structure
              </p>
              <p className="font-mono text-xs text-[var(--ink-muted)]">
                Example: L 17110 MH 1973 PLC 019786
              </p>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {CIN_PARTS.map((part) => (
                <div
                  key={part.label}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-xs font-semibold ${part.tint}`}
                    >
                      {part.code}
                    </span>
                    <span className="text-[10px] font-medium text-[var(--ink-muted)]">
                      {part.chars}
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-[var(--ink-primary)]">
                    {part.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[var(--ink-secondary)]">
                    {part.detail}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-3 flex flex-col gap-1 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--ink-secondary)] sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="font-semibold text-[var(--ink-primary)]">
                  LLPIN Format:
                </span>{" "}
                <code className="rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-primary)]">
                  AAA-1234
                </code>{" "}
                (3 uppercase letters + hyphen + 4 digits).
              </div>
              <p className="text-[11px] text-[var(--ink-muted)]">
                Note: LLPINs do not encode state or incorporation year inside
                the identifier.
              </p>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}