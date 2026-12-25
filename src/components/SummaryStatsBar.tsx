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
  }[] = [
    {
      key: "all",
      label: "All Lines",
      count: summary.total,
      icon: Layers,
      accent: "text-[var(--brand-primary)]",
    },
    {
      key: "valid",
      label: "Valid",
      count: summary.valid,
      icon: CheckCircle2,
      accent: "text-[var(--valid-text)]",
    },
    {
      key: "invalid",
      label: "Issues Found",
      count: summary.invalid,
      icon: XCircle,
      accent: "text-[var(--invalid-text)]",
    },
    {
      key: "company",
      label: "Companies (CIN)",
      count: summary.companies,
      icon: Building2,
      accent: "text-[#1D4ED8]",
    },
    {
      key: "llp",
      label: "LLPs (LLPIN)",
      count: summary.llps,
      icon: Briefcase,
      accent: "text-[#93370D]",
    },
  ];

  return (
    <section
      aria-label="Filter results by category"
      className="mt-6 grid min-w-0 grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5"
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
            className={`card-elevated flex min-w-0 cursor-pointer flex-col justify-between rounded-xl border p-3.5 text-left transition-all ${
              isActive
                ? "border-[var(--brand-primary)] bg-[var(--brand-soft)] ring-1 ring-[var(--brand-primary)]"
                : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:bg-[var(--bg-canvas)]"
            }`}
          >
            <div className="flex min-w-0 items-center justify-between gap-2">
              <span className="truncate text-xs font-medium text-[var(--ink-secondary)]">
                {card.label}
              </span>
              <Icon className={`h-4 w-4 shrink-0 ${card.accent}`} />
            </div>
            <span className="mt-2 font-mono text-2xl font-bold tracking-tight text-[var(--ink-primary)] tabular-nums">
              {card.count}
            </span>
          </button>
        );
      })}
    </section>
  );
}