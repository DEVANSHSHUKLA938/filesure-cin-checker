"use client";

import {
  Briefcase,
  Building2,
  CheckCircle2,
  Layers,
  XCircle,
} from "lucide-react";
import type { BatchSummary, FilterKey } from "@/lib/mca/types";

interface SummaryStatsBarProps {
  summary: BatchSummary;
  activeFilter: FilterKey;
  onFilterChange: (filter: FilterKey) => void;
}

export function SummaryStatsBar({
  summary,
  activeFilter,
  onFilterChange,
}: SummaryStatsBarProps) {
  if (summary.total === 0) return null;

  const cards: {
    key: FilterKey;
    label: string;
    count: number;
    icon: typeof Layers;
    accent: string;
    activeBar: string;
  }[] = [
    {
      key: "all",
      label: "All Lines",
      count: summary.total,
      icon: Layers,
      accent: "text-[var(--brand-primary)]",
      activeBar: "bg-[var(--brand-primary)]",
    },
    {
      key: "valid",
      label: "Valid",
      count: summary.valid,
      icon: CheckCircle2,
      accent: "text-[var(--valid-text)]",
      activeBar: "bg-[var(--valid-text)]",
    },
    {
      key: "invalid",
      label: "Issues Found",
      count: summary.invalid,
      icon: XCircle,
      accent: "text-[var(--invalid-text)]",
      activeBar: "bg-[var(--invalid-text)]",
    },
    {
      key: "company",
      label: "Companies (CIN)",
      count: summary.companies,
      icon: Building2,
      accent: "text-[#1D4ED8]",
      activeBar: "bg-[#1D4ED8]",
    },
    {
      key: "llp",
      label: "LLPs (LLPIN)",
      count: summary.llps,
      icon: Briefcase,
      accent: "text-[#93370D]",
      activeBar: "bg-[#93370D]",
    },
  ];

  return (
    <section
      aria-label="Filter results by category"
      className="mt-6 grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        const isActive = activeFilter === card.key;

        return (
          <button
            key={card.key}
            type="button"
            onClick={() => onFilterChange(card.key)}
            aria-pressed={isActive}
            style={isActive ? { backgroundColor: "#eaf3f5" } : undefined}
            className={`card-elevated relative flex min-w-0 cursor-pointer flex-col justify-between overflow-hidden rounded-xl border p-3.5 text-left transition-all ${
              isActive
                ? "border-[var(--brand-primary)] bg-[var(--brand-soft)] ring-1 ring-[var(--brand-primary)]"
                : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:bg-[var(--bg-canvas)]"
            }`}
          >
            {isActive && (
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-0.5 ${card.activeBar}`}
              />
            )}

            <div className="flex min-w-0 items-center justify-between gap-2">
              <span className="truncate text-xs font-medium text-[var(--ink-secondary)]">
                {card.label}
              </span>
              <Icon className={`h-4 w-4 shrink-0 ${card.accent}`} />
            </div>

            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <span className="font-mono text-2xl font-bold tracking-tight text-[var(--ink-primary)] tabular-nums">
                {card.count}
              </span>
              {isActive && (
                <span className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--brand-primary)] ring-1 ring-[var(--brand-border)]">
                  Active
                </span>
              )}
            </div>
          </button>
        );
      })}
    </section>
  );
}