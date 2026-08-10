"use client";

import { useState } from "react";
import clsx from "clsx";

import { DEMAND_STATUS, type Demand, type DemandStatus } from "@/lib/types";

interface DemandsTableProps {
  demands: Demand[];
  isLoading: boolean;
  error?: string;
  hasActiveFilters?: boolean;
  onStatusChange: (id: number, status: DemandStatus) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

const STATUS_STYLES: Record<DemandStatus, string> = {
  Pendente: "bg-yellow-100 text-yellow-800",
  "Em andamento": "bg-blue-100 text-blue-800",
  Concluída: "bg-green-100 text-green-800",
  Cancelada: "bg-gray-100 text-gray-800",
};

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function StatusBadge({ status }: { status: DemandStatus }) {
  return (
    <span
      className={clsx(
        "inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium",
        STATUS_STYLES[status],
      )}
    >
      {status}
    </span>
  );
}

function TableSkeleton() {
  return (
    <div className="animate-pulse space-y-3" aria-hidden>
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-12 rounded bg-gray-100" />
      ))}
    </div>
  );
}

function DemandRow({
  demand,
  busy,
  onStatusChange,
  onDelete,
}: {
  demand: Demand;
  busy: boolean;
  onStatusChange: (id: number, status: DemandStatus) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}) {
  return (
    <tr className={clsx("border-b border-gray-100", busy && "opacity-50")}>
      <td className="px-4 py-3 font-medium text-gray-900">{demand.titulo}</td>
      <td className="px-4 py-3 text-gray-700">{demand.solicitante}</td>
      <td className="hidden px-4 py-3 text-center text-gray-700 lg:table-cell">
        {demand.impacto}
      </td>
      <td className="hidden px-4 py-3 text-center text-gray-700 lg:table-cell">
        {demand.urgencia}
      </td>
      <td className="px-4 py-3 text-center font-semibold text-gray-900">
        {demand.prioridade}
      </td>
      <td className="px-4 py-3">
        <StatusBadge status={demand.status} />
      </td>
      <td className="hidden whitespace-nowrap px-4 py-3 text-sm text-gray-600 lg:table-cell">
        {formatDate(demand.data_criacao)}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor={`status-${demand.id}`}>
            Alterar status
          </label>
          <select
            id={`status-${demand.id}`}
            value={demand.status}
            disabled={busy}
            onChange={(e) =>
              onStatusChange(demand.id, e.target.value as DemandStatus)
            }
            className="rounded border border-gray-300 bg-white px-2 py-1 text-sm text-gray-900 focus:border-blue-600 focus:outline-none disabled:cursor-not-allowed disabled:text-gray-500"
          >
            {DEMAND_STATUS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={busy}
            onClick={() => onDelete(demand.id)}
            className="rounded px-2 py-1 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Excluir
          </button>
        </div>
      </td>
    </tr>
  );
}

/** Versão em card para telas pequenas. */
function DemandCard({
  demand,
  busy,
  onStatusChange,
  onDelete,
}: {
  demand: Demand;
  busy: boolean;
  onStatusChange: (id: number, status: DemandStatus) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}) {
  return (
    <div
      className={clsx(
        "rounded-lg border border-gray-200 p-4 shadow-sm",
        busy && "opacity-50",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-medium text-gray-900">{demand.titulo}</h3>
        <StatusBadge status={demand.status} />
      </div>
      <p className="mt-1 text-sm text-gray-600">{demand.solicitante}</p>
      <div className="mt-2 flex gap-4 text-sm text-gray-700">
        <span>Impacto: {demand.impacto}</span>
        <span>Urgência: {demand.urgencia}</span>
        <span className="font-semibold">Prioridade: {demand.prioridade}</span>
      </div>
      <p className="mt-1 text-xs text-gray-500">
        {formatDate(demand.data_criacao)}
      </p>
      <div className="mt-3 flex items-center gap-2">
        <select
          aria-label="Alterar status"
          value={demand.status}
          disabled={busy}
          onChange={(e) =>
            onStatusChange(demand.id, e.target.value as DemandStatus)
          }
          className="flex-1 rounded border border-gray-300 bg-white px-2 py-1 text-sm focus:border-blue-500 focus:outline-none disabled:cursor-not-allowed"
        >
          {DEMAND_STATUS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={busy}
          onClick={() => onDelete(demand.id)}
          className="rounded px-3 py-1 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Excluir
        </button>
      </div>
    </div>
  );
}

export default function DemandsTable({
  demands,
  isLoading,
  error,
  hasActiveFilters = false,
  onStatusChange,
  onDelete,
}: DemandsTableProps) {
  // Guarda os ids em processamento para desabilitar a linha durante a ação.
  const [busyIds, setBusyIds] = useState<Set<number>>(new Set());

  function setBusy(id: number, value: boolean) {
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (value) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function handleStatusChange(id: number, status: DemandStatus) {
    setBusy(id, true);
    try {
      await onStatusChange(id, status);
    } finally {
      setBusy(id, false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Tem certeza que deseja excluir esta demanda?")) return;
    setBusy(id, true);
    try {
      await onDelete(id);
    } finally {
      setBusy(id, false);
    }
  }

  if (isLoading) return <TableSkeleton />;

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (demands.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-500">
        {hasActiveFilters
          ? "Nenhum resultado com esses filtros"
          : "Nenhuma demanda encontrada"}
      </div>
    );
  }

  return (
    <>
      {/* Desktop: tabela */}
      <div className="hidden overflow-x-auto rounded-lg border border-gray-200 md:block">
        <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
          <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-600">
            <tr>
              <th className="px-4 py-3">Título</th>
              <th className="px-4 py-3">Solicitante</th>
              <th className="hidden px-4 py-3 text-center lg:table-cell">
                Impacto
              </th>
              <th className="hidden px-4 py-3 text-center lg:table-cell">
                Urgência
              </th>
              <th className="px-4 py-3 text-center">Prioridade</th>
              <th className="px-4 py-3">Status</th>
              <th className="hidden px-4 py-3 lg:table-cell">
                Data de criação
              </th>
              <th className="px-4 py-3">Ações</th>
            </tr>
          </thead>
          <tbody>
            {demands.map((demand) => (
              <DemandRow
                key={demand.id}
                demand={demand}
                busy={busyIds.has(demand.id)}
                onStatusChange={handleStatusChange}
                onDelete={handleDelete}
              />
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: cards */}
      <div className="space-y-3 md:hidden">
        {demands.map((demand) => (
          <DemandCard
            key={demand.id}
            demand={demand}
            busy={busyIds.has(demand.id)}
            onStatusChange={handleStatusChange}
            onDelete={handleDelete}
          />
        ))}
      </div>
    </>
  );
}
