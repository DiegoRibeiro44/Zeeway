from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import models, schemas
from app.models import Demand, DemandStatus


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
    status: DemandStatus | None = None,
    requester: str | None = None,
    impact: int | None = None,
) -> list[Demand]:
    """Lista demandas aplicando filtros opcionais.

    A ordenação por prioridade `(impacto * 2 + urgência)` é feita no banco,
    da maior para a menor, para manter a regra no servidor.
    """
    stmt = select(Demand)

    if status is not None:
        stmt = stmt.where(Demand.status == status)
    if requester is not None:
        stmt = stmt.where(Demand.requester.ilike(f"%{requester}%"))
    if impact is not None:
        stmt = stmt.where(Demand.impact == impact)

    priority_expr = (Demand.impact * 2) + Demand.urgency
    stmt = stmt.order_by(priority_expr.desc(), Demand.created_at.desc())

    return list(db.execute(stmt).scalars().all())


def update_demand(
    db: Session, demand: Demand, data: schemas.DemandUpdate
) -> Demand:
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(demand, field, value)
    db.commit()
    db.refresh(demand)
    return demand


def update_status(
    db: Session, demand: Demand, status: DemandStatus
) -> Demand:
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
        pending=counts.get(DemandStatus.PENDENTE, 0),
        in_progress=counts.get(DemandStatus.EM_ANDAMENTO, 0),
        completed=counts.get(DemandStatus.CONCLUIDA, 0),
    )
