// Tipos compartilhados do domínio de Demandas (espelham os schemas do back-end).

export const DEMAND_STATUSES = [
  "Pendente",
  "Em andamento",
  "Concluída",
  "Cancelada",
] as const;

export type DemandStatus = (typeof DEMAND_STATUSES)[number];

export interface Demand {
  id: number;
  titulo: string;
  descricao: string | null;
  solicitante: string;
  impacto: number;
  urgencia: number;
  prioridade: number;
  status: DemandStatus;
  data_criacao: string;
}

export interface DemandCreate {
  titulo: string;
  descricao?: string | null;
  solicitante: string;
  impacto: number;
  urgencia: number;
}

export type DemandUpdate = Partial<DemandCreate> & { status?: DemandStatus };

export interface DemandSummary {
  total: number;
  pendentes: number;
  em_andamento: number;
  concluidas: number;
}

export interface DemandFilters {
  status?: DemandStatus;
  solicitante?: string;
  impacto?: number;
}
