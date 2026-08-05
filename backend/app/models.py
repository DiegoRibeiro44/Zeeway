from datetime import datetime

from sqlalchemy import DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, validates

from app.database import Base

# Status válidos para uma demanda (mantidos como constantes reutilizáveis).
STATUS_PENDENTE = "Pendente"
STATUS_EM_ANDAMENTO = "Em andamento"
STATUS_CONCLUIDA = "Concluída"
STATUS_CANCELADA = "Cancelada"

VALID_STATUSES = (
    STATUS_PENDENTE,
    STATUS_EM_ANDAMENTO,
    STATUS_CONCLUIDA,
    STATUS_CANCELADA,
)


class Demand(Base):
    """Demanda de produto.

    A prioridade NÃO é persistida: é derivada de impacto e urgência via
    `@property`, mantendo a regra de negócio em um único lugar
    (`Prioridade = (impacto * 2) + urgência`).
    """

    __tablename__ = "demands"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True, autoincrement=True, index=True
    )
    titulo: Mapped[str] = mapped_column(String(255), nullable=False)
    descricao: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    solicitante: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    impacto: Mapped[int] = mapped_column(Integer, nullable=False)
    urgencia: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(
        String(50), nullable=False, default=STATUS_PENDENTE, index=True
    )
    data_criacao: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=datetime.utcnow
    )
    data_atualizacao: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
    )

    @validates("impacto", "urgencia")
    def _validate_range(self, key: str, value: int) -> int:
        """Garante a faixa 1-5 também na camada de modelo (defesa em profundidade)."""
        if value is None or not (1 <= value <= 5):
            raise ValueError(f"{key} deve estar entre 1 e 5")
        return value

    @validates("status")
    def _validate_status(self, key: str, value: str) -> str:
        if value not in VALID_STATUSES:
            raise ValueError(
                f"status inválido: {value!r}. Válidos: {', '.join(VALID_STATUSES)}"
            )
        return value

    @property
    def prioridade(self) -> int:
        """Pontuação de prioridade calculada no servidor."""
        return (self.impacto * 2) + self.urgencia
