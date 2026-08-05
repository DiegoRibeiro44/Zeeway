"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import DemandDialog from "@/components/DemandDialog";
import DemandsTable from "@/components/DemandsTable";
import SummaryPanel from "@/components/SummaryPanel";
import { demandService } from "@/lib/api";
import {
  DEMAND_STATUS,
  IMPACT_LEVELS,
  type Demand,
  type DemandCreate,
  type DemandFilters,
  type DemandStatus,
  type Summary,
} from "@/lib/types";

const EMPTY_SUMMARY: Summary = {
  total: 0,
  pendentes: 0,
  em_andamento: 0,
  concluidas: 0,
};

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Ocorreu um erro inesperado.";
}

export default function HomePage() {
  const [demands, setDemands] = useState<Demand[]>([]);
  const [summary, setSummary] = useState<Summary>(EMPTY_SUMMARY);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filters, setFilters] = useState<DemandFilters>({});
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const [demandsError, setDemandsError] = useState<string>();
  const [summaryError, setSummaryError] = useState<string>();

  // Distingue o primeiro carregamento (skeleton) das atualizações (indicador discreto).
  const hasLoaded = useRef(false);

  const loadDemands = useCallback(async () => {
    if (hasLoaded.current) setIsRefreshing(true);
    else setIsLoading(true);
    setDemandsError(undefined);
    try {
      const data = await demandService.fetchDemands(filters);
      setDemands(data);
    } catch (err) {
      setDemandsError(errorMessage(err));
    } finally {
      hasLoaded.current = true;
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [filters]);

  const loadSummary = useCallback(async () => {
    try {
      const data = await demandService.fetchSummary();
      setSummary(data);
      setSummaryError(undefined);
    } catch (err) {
      setSummaryError(errorMessage(err));
    }
  }, []);

  // Recarrega a lista ao montar e sempre que os filtros mudam (com debounce
  // para não disparar uma requisição a cada tecla no campo "solicitante").
  useEffect(() => {
    const timer = setTimeout(() => {
      loadDemands();
    }, 300);
    return () => clearTimeout(timer);
  }, [loadDemands]);

  useEffect(() => {
    // Adiado para fora do ciclo síncrono do efeito (evita cascata de renders).
    const timer = setTimeout(loadSummary, 0);
    return () => clearTimeout(timer);
  }, [loadSummary]);

  function handleFilterChange(partial: Partial<DemandFilters>) {
    setFilters((prev) => {
      const next = { ...prev, ...partial };
      // Remove chaves vazias para não enviar query params sem valor.
      (Object.keys(next) as (keyof DemandFilters)[]).forEach((key) => {
        if (next[key] === undefined || next[key] === "") delete next[key];
      });
      return next;
    });
  }

  function clearFilters() {
    setFilters({});
  }

  function handleCreateDemand() {
    setIsDialogOpen(true);
  }

  async function handleSaveDemand(data: DemandCreate) {
    // Erros são propagados para o DemandDialog/DemandForm exibir e permitir retry.
    await demandService.createDemand(data);
    await Promise.all([loadDemands(), loadSummary()]);
  }

  async function handleStatusChange(id: number, status: DemandStatus) {
    try {
      await demandService.updateStatus(id, status);
      await Promise.all([loadDemands(), loadSummary()]);
    } catch (err) {
      setDemandsError(errorMessage(err));
    }
  }

  async function handleDeleteDemand(id: number) {
    try {
      await demandService.deleteDemand(id);
      await Promise.all([loadDemands(), loadSummary()]);
    } catch (err) {
      setDemandsError(errorMessage(err));
    }
  }

  const hasActiveFilters = Object.keys(filters).length > 0;
  const selectClass =
    "rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none";

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900">
            Painel de Demandas
          </h1>
          {isRefreshing && (
            <span className="text-xs text-gray-400" role="status">
              atualizando…
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleCreateDemand}
          className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          + Nova Demanda
        </button>
      </header>

      <section className="mb-8">
        <SummaryPanel
          summary={summary}
          isLoading={isLoading}
          error={summaryError}
        />
      </section>

      <section className="mb-4 flex flex-wrap items-end gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <div className="flex flex-col">
          <label
            htmlFor="filter-status"
            className="mb-1 text-xs font-medium text-gray-600"
          >
            Status
          </label>
          <select
            id="filter-status"
            value={filters.status ?? ""}
            onChange={(e) =>
              handleFilterChange({
                status: (e.target.value || undefined) as
                  | DemandStatus
                  | undefined,
              })
            }
            className={selectClass}
          >
            <option value="">Todos</option>
            {DEMAND_STATUS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col">
          <label
            htmlFor="filter-solicitante"
            className="mb-1 text-xs font-medium text-gray-600"
          >
            Solicitante
          </label>
          <input
            id="filter-solicitante"
            type="text"
            value={filters.solicitante ?? ""}
            placeholder="Buscar por solicitante"
            onChange={(e) =>
              handleFilterChange({ solicitante: e.target.value || undefined })
            }
            className={selectClass}
          />
        </div>

        <div className="flex flex-col">
          <label
            htmlFor="filter-impacto"
            className="mb-1 text-xs font-medium text-gray-600"
          >
            Impacto
          </label>
          <select
            id="filter-impacto"
            value={filters.impacto ?? ""}
            onChange={(e) =>
              handleFilterChange({
                impacto: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            className={selectClass}
          >
            <option value="">Todos</option>
            {IMPACT_LEVELS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="rounded border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Limpar Filtros
          </button>
        )}
      </section>

      {demandsError && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <span>{demandsError}</span>
          <button
            type="button"
            onClick={() => loadDemands()}
            className="rounded bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700"
          >
            Tentar novamente
          </button>
        </div>
      )}

      <DemandsTable
        demands={demands}
        isLoading={isLoading}
        onStatusChange={handleStatusChange}
        onDelete={handleDeleteDemand}
      />

      <DemandDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onSubmit={handleSaveDemand}
      />
    </main>
  );
}
