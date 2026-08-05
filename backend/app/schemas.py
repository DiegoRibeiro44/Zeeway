from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, computed_field

from app.models import VALID_STATUSES

# Type alias para o status, restrito aos valores válidos.
DemandStatusLiteral = Literal[
    "Pendente", "Em andamento", "Concluída", "Cancelada"
]


class DemandCreate(BaseModel):
    """Payload de criação de demanda."""

    titulo: str = Field(..., min_length=1, max_length=255)
    descricao: str | None = Field(None, max_length=1000)
    solicitante: str = Field(..., min_length=1, max_length=255)
    impacto: int = Field(..., ge=1, le=5)
    urgencia: int = Field(..., ge=1, le=5)


class DemandUpdate(BaseModel):
    """Atualização parcial: todos os campos opcionais."""

    titulo: str | None = Field(None, min_length=1, max_length=255)
    descricao: str | None = Field(None, max_length=1000)
    solicitante: str | None = Field(None, min_length=1, max_length=255)
    impacto: int | None = Field(None, ge=1, le=5)
    urgencia: int | None = Field(None, ge=1, le=5)
    status: DemandStatusLiteral | None = None


class DemandStatusUpdate(BaseModel):
    """Payload dedicado à alteração de status."""

    status: DemandStatusLiteral


class DemandResponse(BaseModel):
    """Representação de leitura, com a prioridade calculada."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    titulo: str
    descricao: str | None
    solicitante: str
    impacto: int
    urgencia: int
    status: str
    data_criacao: datetime

    @computed_field  # type: ignore[misc]
    @property
    def prioridade(self) -> int:
        return (self.impacto * 2) + self.urgencia


class DemandSummary(BaseModel):
    """Resumo agregado exibido na tela principal."""

    total: int
    pendentes: int
    em_andamento: int
    concluidas: int
