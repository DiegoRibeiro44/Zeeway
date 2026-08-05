"use client";

import type { Summary } from "@/lib/types";

interface SummaryPanelProps {
  summary: Summary;
  isLoading: boolean;
  error?: string;
}

interface CardConfig {
  key: keyof Summary;
  label: string;
  icon: string;
  bg: string;
}

const CARDS: CardConfig[] = [
  { key: "total", label: "Total de demandas", icon: "#", bg: "bg-blue-50" },
  { key: "pendentes", label: "Pendentes", icon: "⏳", bg: "bg-yellow-50" },
  {
    key: "em_andamento",
    label: "Em andamento",
    icon: "▶️",
    bg: "bg-purple-50",
  },
  { key: "concluidas", label: "Concluídas", icon: "✅", bg: "bg-green-50" },
];

// Mobile: 1 coluna (stack) · Tablet (md): 2x2 · Desktop (lg): 4 em linha.
const GRID = "grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4";

function SkeletonCards() {
  return (
    <div className={GRID} aria-hidden>
      {CARDS.map((card) => (
        <div
          key={card.key}
          className="h-24 animate-pulse rounded-lg bg-gray-100"
        />
      ))}
    </div>
  );
}

export default function SummaryPanel({
  summary,
  isLoading,
  error,
}: SummaryPanelProps) {
  if (isLoading) return <SkeletonCards />;

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  return (
    <div className={GRID}>
      {CARDS.map((card) => (
        <div
          key={card.key}
          className={`flex items-center justify-between rounded-lg border border-gray-100 p-4 shadow-sm ${card.bg}`}
        >
          <div>
            <p className="text-3xl font-bold text-gray-900">
              {summary[card.key]}
            </p>
            <p className="mt-1 text-sm text-gray-600">{card.label}</p>
          </div>
          <span
            className="text-2xl font-bold text-gray-400"
            aria-hidden
          >
            {card.icon}
          </span>
        </div>
      ))}
    </div>
  );
}
