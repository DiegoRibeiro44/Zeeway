from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import schemas
from app.models import (
    STATUS_CONCLUIDA,
    STATUS_EM_ANDAMENTO,
    STATUS_PENDENTE,
    Demand,
)


def create_demand(db: Session, data: schemas.DemandCreate) -> Demand:
    demand = Demand(**data.model_dump())
    db.add(demand)
    db.commit()
    db.refresh(demand)
    return demand


def get_demand(db: Session, demand_id: int) -> Demand | None:
    return db.get(Demand, demand_id)


def list_demands(
    db: Session,
    *,
    status: str | None = None,
    solicitante: str | None = None,
    impacto: int | None = None,
) -> list[Demand]:
    """Lista demandas aplicando filtros opcionais.

    A ordenação por prioridade `(impacto * 2 + urgência)` é feita no banco,
    da maior para a menor, mantendo a regra no servidor.
    """
    stmt = select(Demand)

    if status is not None:
        stmt = stmt.where(Demand.status == status)
    if solicitante is not None:
        stmt = stmt.where(Demand.solicitante.ilike(f"%{solicitante}%"))
    if impacto is not None:
        stmt = stmt.where(Demand.impacto == impacto)

    prioridade_expr = (Demand.impacto * 2) + Demand.urgencia
    stmt = stmt.order_by(prioridade_expr.desc(), Demand.data_criacao.desc())

    return list(db.execute(stmt).scalars().all())


def update_demand(
    db: Session, demand: Demand, data: schemas.DemandUpdate
) -> Demand:
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(demand, field, value)
    db.commit()
    db.refresh(demand)
    return demand


def update_status(db: Session, demand: Demand, status: str) -> Demand:
    demand.status = status
    db.commit()
    db.refresh(demand)
    return demand


def delete_demand(db: Session, demand: Demand) -> None:
    db.delete(demand)
    db.commit()


def get_summary(db: Session) -> schemas.DemandSummary:
    rows = db.execute(
        select(Demand.status, func.count(Demand.id)).group_by(Demand.status)
    ).all()
    counts = {status: count for status, count in rows}
    return schemas.DemandSummary(
        total=sum(counts.values()),
        pendentes=counts.get(STATUS_PENDENTE, 0),
        em_andamento=counts.get(STATUS_EM_ANDAMENTO, 0),
        concluidas=counts.get(STATUS_CONCLUIDA, 0),
    )
