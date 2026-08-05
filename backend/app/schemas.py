from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, computed_field, field_validator

from app.models import VALID_STATUSES

# Type alias para o status, restrito aos valores válidos.
DemandStatusLiteral = Literal[
    "Pendente", "Em andamento", "Concluída", "Cancelada"
]


def _validar_titulo(v: str) -> str:
    v = v.strip()
    if len(v) < 3:
        raise ValueError("Título deve ter no mínimo 3 caracteres")
    if len(v) > 255:
        raise ValueError("Título deve ter no máximo 255 caracteres")
    return v


def _validar_descricao(v: str | None) -> str | None:
    if v is None:
        return v
    if len(v) > 1000:
        raise ValueError("Descrição deve ter no máximo 1000 caracteres")
    return v


def _validar_solicitante(v: str) -> str:
    v = v.strip()
    if len(v) < 3:
        raise ValueError("Solicitante deve ter no mínimo 3 caracteres")
    if len(v) > 255:
        raise ValueError("Solicitante deve ter no máximo 255 caracteres")
    return v


def _validar_impacto(v: int) -> int:
    if v < 1 or v > 5:
        raise ValueError("Impacto deve estar entre 1 e 5")
    return v


def _validar_urgencia(v: int) -> int:
    if v < 1 or v > 5:
        raise ValueError("Urgência deve estar entre 1 e 5")
    return v


def _validar_status(v: str) -> str:
    if v not in VALID_STATUSES:
        raise ValueError(
            "Status inválido. Valores permitidos: "
            + ", ".join(VALID_STATUSES)
        )
    return v


class DemandCreate(BaseModel):
    """Payload de criação de demanda."""

    titulo: str
    descricao: str | None = None
    solicitante: str
    impacto: int
    urgencia: int

    _v_titulo = field_validator("titulo")(_validar_titulo)
    _v_descricao = field_validator("descricao")(_validar_descricao)
    _v_solicitante = field_validator("solicitante")(_validar_solicitante)
    _v_impacto = field_validator("impacto")(_validar_impacto)
    _v_urgencia = field_validator("urgencia")(_validar_urgencia)


class DemandUpdate(BaseModel):
    """Atualização parcial: todos os campos opcionais.

    Os validators só executam sobre valores efetivamente informados, pois
    `None` representa "campo não enviado" e é ignorado nas checagens.
    """

    titulo: str | None = None
    descricao: str | None = None
    solicitante: str | None = None
    impacto: int | None = None
    urgencia: int | None = None
    status: str | None = None

    @field_validator("titulo")
    @classmethod
    def validate_titulo(cls, v: str | None) -> str | None:
        return _validar_titulo(v) if v is not None else v

    @field_validator("descricao")
    @classmethod
    def validate_descricao(cls, v: str | None) -> str | None:
        return _validar_descricao(v)

    @field_validator("solicitante")
    @classmethod
    def validate_solicitante(cls, v: str | None) -> str | None:
        return _validar_solicitante(v) if v is not None else v

    @field_validator("impacto")
    @classmethod
    def validate_impacto(cls, v: int | None) -> int | None:
        return _validar_impacto(v) if v is not None else v

    @field_validator("urgencia")
    @classmethod
    def validate_urgencia(cls, v: int | None) -> int | None:
        return _validar_urgencia(v) if v is not None else v

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str | None) -> str | None:
        return _validar_status(v) if v is not None else v


class DemandStatusUpdate(BaseModel):
    """Payload dedicado à alteração de status."""

    status: str

    _v_status = field_validator("status")(_validar_status)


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
