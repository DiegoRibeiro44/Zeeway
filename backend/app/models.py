import enum
from datetime import datetime

from sqlalchemy import DateTime, Enum, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class DemandStatus(str, enum.Enum):
    """Status possíveis de uma demanda (valores exibidos no produto)."""

    PENDENTE = "Pendente"
    EM_ANDAMENTO = "Em andamento"
    CONCLUIDA = "Concluída"
    CANCELADA = "Cancelada"


class Demand(Base):
    """Demanda de produto.

    A prioridade NÃO é persistida: é uma propriedade derivada calculada no
    servidor a partir de impacto e urgência, mantendo a regra de negócio em um
    único lugar (`Prioridade = (Impacto x 2) + Urgência`).
    """

    __tablename__ = "demands"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    requester: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    impact: Mapped[int] = mapped_column(Integer, nullable=False)
    urgency: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[DemandStatus] = mapped_column(
        Enum(DemandStatus),
        nullable=False,
        default=DemandStatus.PENDENTE,
        index=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=datetime.utcnow
    )

    @property
    def priority(self) -> int:
        """Pontuação de prioridade calculada no servidor."""
        return (self.impact * 2) + self.urgency
