from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, computed_field

from app.models import DemandStatus


class DemandBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: str = Field("", max_length=5000)
    requester: str = Field(..., min_length=1, max_length=120)
    impact: int = Field(..., ge=1, le=5)
    urgency: int = Field(..., ge=1, le=5)


class DemandCreate(DemandBase):
    """Payload de criação de demanda."""


class DemandUpdate(BaseModel):
    """Atualização parcial de uma demanda (todos os campos opcionais)."""

    title: str | None = Field(None, min_length=1, max_length=200)
    description: str | None = Field(None, max_length=5000)
    requester: str | None = Field(None, min_length=1, max_length=120)
    impact: int | None = Field(None, ge=1, le=5)
    urgency: int | None = Field(None, ge=1, le=5)
    status: DemandStatus | None = None


class DemandStatusUpdate(BaseModel):
    """Payload dedicado à alteração de status."""

    status: DemandStatus


class DemandRead(DemandBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: DemandStatus
    created_at: datetime

    @computed_field  # type: ignore[misc]
    @property
    def priority(self) -> int:
        return (self.impact * 2) + self.urgency


class DemandSummary(BaseModel):
    """Resumo agregado exibido na tela principal."""

    total: int
    pending: int
    in_progress: int
    completed: int
