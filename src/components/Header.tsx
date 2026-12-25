"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  FileSearch2,
  Info,
  Lock,
} from "lucide-react";

const CIN_PARTS = [
  {
    code: "L / U",
    chars: "1 char",
    label: "Listing Status",
    detail: "L = Listed on exchange, U = Unlisted",
    tint: "bg-[var(--brand-soft)] text-[var(--brand-primary)] border-[var(--brand-border)]",
  },
  {
    code: "17110",
    chars: "5 digits",
    label: "NIC Industry",
    detail: "5-digit economic activity code (01–99)",
    tint: "bg-[var(--bg-subtle)] text-[var(--ink-primary)] border-[var(--border-strong)]",
  },
  {
    code: "MH",
    chars: "2 letters",
    label: "ROC State",
    detail: "Official MCA state code (e.g. TG, UR, CT)",
    tint: "bg-[var(--warn-bg)] text-[var(--warn-text)] border-[var(--warn-border)]",
  },
  {
    code: "1973",
    chars: "4 digits",
    label: "Inc. Year",
    detail: "Year of incorporation (1850–present)",
    tint: "bg-[var(--bg-subtle)] text-[var(--brand-primary)] border-[var(--brand-border)]",
  },
  {
    code: "PLC",
    chars: "3 letters",
    label: "Company Type",
    detail: "PTC, PLC, OPC, GOI, SGC, NPL, FTC, etc.",
    tint: "bg-[var(--valid-bg)] text-[var(--valid-text)] border-[var(--valid-border)]",
  },
  {
    code: "019786",
    chars: "6 digits",
    label: "ROC Reg. No.",
    detail: "Unique registration serial number",
    tint: "bg-[var(--bg-subtle)] text-[var(--ink-secondary)] border-[var(--border-hairline)]",
  },
];

export function Header() {
  const [showGuide, setShowGuide] = useState(false);

  return (
    <header
      className="bg-header-grid isolate border-b border-white/10"
      style={{ backgroundColor: "#0b2b36", color: "#ffffff" }}
    >
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 shadow-xs"
              style={{ color: "#99f6e4" }}
            >
              <FileSearch2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1
                  className="text-xl font-bold tracking-tight sm:text-2xl"
                  style={{ color: "#ffffff" }}
                >
                  CIN &amp; LLPIN Checker
                </h1>
                <span
                  className="inline-flex items-center rounded-md border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: "#ccfbf1" }}
                >
                  MCA21 Spec
                </span>
              </div>
              <p
                className="mt-1.5 max-w-xl text-xs leading-relaxed sm:text-sm"
                style={{ color: "#cbd5e1" }}
              >
                Deterministic batch validation, segment diagnostics, and
                reversible auto-fix for Indian companies &amp; LLPs.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <span
              className="hidden items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 font-mono text-[11px] font-medium md:inline-flex"
              style={{ color: "#e2e8f0" }}
            >
              <Lock className="h-3.5 w-3.5" style={{ color: "#5eead4" }} />
              Local-Only
            </span>

            <button
              type="button"
              onClick={() => setShowGuide((prev) => !prev)}
              aria-expanded={showGuide}
              className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold transition-colors hover:border-teal-300/50 hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-teal-300/70"
              style={{ color: "#ffffff" }}
            >
              <Info className="h-3.5 w-3.5" style={{ color: "#5eead4" }} />
              <span>CIN &amp; LLPIN spec</span>
              {showGuide ? (
                <ChevronUp className="h-3.5 w-3.5" style={{ color: "#99f6e4" }} />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" style={{ color: "#99f6e4" }} />
              )}
            </button>
          </div>
        </div>

        {showGuide && (
          <div
            className="card-elevated animate-slide-up mt-5 rounded-xl border border-white/15 bg-[var(--bg-surface)] p-4 sm:p-5"
            style={{ backgroundColor: "#ffffff", color: "#101828" }}
          >
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
                21-Character CIN Statutory Structure
              </p>
              <p className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                Example: L 17110 MH 1973 PLC 019786
              </p>
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {CIN_PARTS.map((part) => (
                <div
                  key={part.label}
                  className="min-w-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-xs font-semibold ${part.tint}`}
                    >
                      {part.code}
                    </span>
                    <span className="font-mono text-[10px] font-medium text-[var(--ink-muted)] tabular-nums">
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

            <div className="mt-3.5 flex flex-col gap-1 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--ink-secondary)] sm:flex-row sm:items-center sm:justify-between">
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