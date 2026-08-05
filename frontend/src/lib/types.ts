// Tipos compartilhados do domínio de Demandas (espelham os schemas do back-end).

export type DemandStatus =
  | "Pendente"
  | "Em andamento"
  | "Concluída"
  | "Cancelada";

export interface Demand {
  id: number;
  titulo: string;
  descricao: string;
  solicitante: string;
  impacto: number; // 1-5
  urgencia: number; // 1-5
  prioridade: number; // calculada
  status: DemandStatus;
  data_criacao: string; // ISO 8601
}

export type DemandCreate = Omit<Demand, "id" | "prioridade" | "data_criacao">;

export type DemandUpdate = Partial<
  Omit<Demand, "id" | "prioridade" | "data_criacao">
>;

export interface Summary {
  total: number;
  pendentes: number;
  em_andamento: number;
  concluidas: number;
}

export const DEMAND_STATUS: DemandStatus[] = [
  "Pendente",
  "Em andamento",
  "Concluída",
  "Cancelada",
];

export const IMPACT_LEVELS: number[] = [1, 2, 3, 4, 5];
export const URGENCY_LEVELS: number[] = [1, 2, 3, 4, 5];

export interface DemandFilters {
  status?: DemandStatus;
  solicitante?: string;
  impacto?: number;
}
