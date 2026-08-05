import axios, { AxiosError } from "axios";

import type {
  Demand,
  DemandCreate,
  DemandFilters,
  DemandStatus,
  DemandUpdate,
  Summary,
} from "@/lib/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: { "Content-Type": "application/json" },
  timeout: 5000, // aborta requisições que passam de 5s
});

/**
 * Normaliza erros do axios em uma Error com mensagem clara para a UI.
 * Extrai `detail` (formato padrão do FastAPI) quando disponível.
 */
function handleError(context: string, error: unknown): never {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ detail?: unknown }>;
    const response = axiosError.response;
    const detail = response?.data?.detail;

    let message: string;
    if (!response) {
      // Sem resposta: timeout (ECONNABORTED) ou falha de rede.
      message = "Erro de conexão. Tente novamente.";
    } else if (response.status >= 500) {
      message = "Erro no servidor. Tente novamente.";
    } else if (Array.isArray(detail) && detail.length > 0) {
      // Erros de validação do FastAPI (422): lista de { loc, msg }.
      message = detail
        .map((item) =>
          typeof item?.msg === "string" ? item.msg : JSON.stringify(item),
        )
        .join("; ");
    } else if (typeof detail === "string") {
      // Ex.: 404 -> "Demanda não encontrada".
      message = detail;
    } else {
      message = `Erro ${response.status} ao ${context}.`;
    }

    console.error(`[api] ${context}:`, axiosError.message, detail ?? "");
    throw new Error(message);
  }

  console.error(`[api] ${context}:`, error);
  throw new Error(`Erro inesperado ao ${context}.`);
}

export const demandService = {
  async fetchDemands(filters?: DemandFilters): Promise<Demand[]> {
    try {
      const params: Record<string, string | number> = {};
      if (filters?.status) params.status = filters.status;
      if (filters?.solicitante) params.solicitante = filters.solicitante;
      if (filters?.impacto) params.impacto = filters.impacto;

      const { data } = await api.get<Demand[]>("/demands", { params });
      return data;
    } catch (error) {
      handleError("listar demandas", error);
    }
  },

  async fetchDemandById(id: number): Promise<Demand> {
    try {
      const { data } = await api.get<Demand>(`/demands/${id}`);
      return data;
    } catch (error) {
      handleError("consultar a demanda", error);
    }
  },

  async createDemand(data: DemandCreate): Promise<Demand> {
    try {
      const response = await api.post<Demand>("/demands", data);
      return response.data;
    } catch (error) {
      handleError("criar a demanda", error);
    }
  },

  async updateDemand(id: number, data: Partial<DemandUpdate>): Promise<Demand> {
    try {
      const response = await api.patch<Demand>(`/demands/${id}`, data);
      return response.data;
    } catch (error) {
      handleError("atualizar a demanda", error);
    }
  },

  async updateStatus(id: number, status: DemandStatus): Promise<Demand> {
    try {
      const { data } = await api.patch<Demand>(`/demands/${id}/status`, {
        status,
      });
      return data;
    } catch (error) {
      handleError("atualizar o status", error);
    }
  },

  async deleteDemand(id: number): Promise<void> {
    try {
      await api.delete(`/demands/${id}`);
    } catch (error) {
      handleError("remover a demanda", error);
    }
  },

  async fetchSummary(): Promise<Summary> {
    try {
      const { data } = await api.get<Summary>("/summary");
      return data;
    } catch (error) {
      handleError("carregar o resumo", error);
    }
  },
};
