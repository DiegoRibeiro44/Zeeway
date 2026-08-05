import axios from "axios";

import type {
  Demand,
  DemandCreate,
  DemandFilters,
  DemandStatus,
  DemandSummary,
  DemandUpdate,
} from "@/lib/types";

const baseURL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export const api = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
});

export async function listDemands(filters: DemandFilters = {}): Promise<Demand[]> {
  const params: Record<string, string | number> = {};
  if (filters.status) params.status = filters.status;
  if (filters.solicitante) params.solicitante = filters.solicitante;
  if (filters.impacto) params.impacto = filters.impacto;

  const { data } = await api.get<Demand[]>("/api/demands", { params });
  return data;
}

export async function getDemand(id: number): Promise<Demand> {
  const { data } = await api.get<Demand>(`/api/demands/${id}`);
  return data;
}

export async function createDemand(payload: DemandCreate): Promise<Demand> {
  const { data } = await api.post<Demand>("/api/demands", payload);
  return data;
}

export async function updateDemand(
  id: number,
  payload: DemandUpdate,
): Promise<Demand> {
  const { data } = await api.patch<Demand>(`/api/demands/${id}`, payload);
  return data;
}

export async function updateDemandStatus(
  id: number,
  status: DemandStatus,
): Promise<Demand> {
  const { data } = await api.patch<Demand>(`/api/demands/${id}/status`, {
    status,
  });
  return data;
}

export async function deleteDemand(id: number): Promise<void> {
  await api.delete(`/api/demands/${id}`);
}

export async function getSummary(): Promise<DemandSummary> {
  const { data } = await api.get<DemandSummary>("/api/summary");
  return data;
}
