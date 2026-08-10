"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import DemandDialog from "@/components/DemandDialog";
import DemandsTable from "@/components/DemandsTable";
import SummaryPanel from "@/components/SummaryPanel";
import Toast from "@/components/Toast";
import { demandService } from "@/lib/api";
import { toast } from "@/lib/useToast";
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
    // Erro é propagado para o DemandForm exibir inline e permitir retry;
    // aqui apenas sinalizamos o sucesso.
    await demandService.createDemand(data);
    await Promise.all([loadDemands(), loadSummary()]);
    toast.success("Demanda criada com sucesso.");
  }

  async function handleStatusChange(id: number, status: DemandStatus) {
    try {
      await demandService.updateStatus(id, status);
      await Promise.all([loadDemands(), loadSummary()]);
      toast.success("Status atualizado.");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function handleDeleteDemand(id: number) {
    try {
      await demandService.deleteDemand(id);
      await Promise.all([loadDemands(), loadSummary()]);
      toast.success("Demanda removida.");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const hasActiveFilters = Object.keys(filters).length > 0;
  const selectClass =
    "w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-500 focus:border-blue-600 focus:outline-none md:w-48";

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900">
            Painel de Demandas
          </h1>
          {isRefreshing && (
            <span className="text-xs text-gray-500" role="status">
              atualizando…
            </span>
          )}
        </div>
        {/* Botão no header em tablet/desktop; no mobile vira FAB flutuante. */}
        <button
          type="button"
          onClick={handleCreateDemand}
          className="hidden rounded bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 md:inline-flex"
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

      <section className="mb-4 flex flex-col gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4 md:flex-row md:flex-wrap md:items-end">
        <div className="flex w-full flex-col md:w-auto">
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

        <div className="flex w-full flex-col md:w-auto">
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

        <div className="flex w-full flex-col md:w-auto">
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
            className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 md:w-auto"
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
        hasActiveFilters={hasActiveFilters}
        onStatusChange={handleStatusChange}
        onDelete={handleDeleteDemand}
      />

      {/* Botão de ação flutuante — apenas no mobile. */}
      <button
        type="button"
        onClick={handleCreateDemand}
        aria-label="Nova demanda"
        className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-blue-700 text-2xl font-bold text-white shadow-lg hover:bg-blue-800 md:hidden"
      >
        +
      </button>

      <DemandDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onSubmit={handleSaveDemand}
      />

      <Toast />
    </main>
  );
}
