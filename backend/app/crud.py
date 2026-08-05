from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import models, schemas
from app.models import (
    STATUS_CONCLUIDA,
    STATUS_EM_ANDAMENTO,
    STATUS_PENDENTE,
    VALID_STATUSES,
    Demand,
)

# Expressão SQL da prioridade — `(impacto * 2) + urgência`. Como `prioridade`
# é uma @property (não uma coluna), a ordenação precisa usar a expressão.
_PRIORIDADE = (Demand.impacto * 2) + Demand.urgencia


def create_demand(db: Session, demand: schemas.DemandCreate) -> models.Demand:
    db_demand = models.Demand(**demand.model_dump())
    db.add(db_demand)
    db.commit()
    db.refresh(db_demand)
    return db_demand


def get_demand(db: Session, demand_id: int) -> models.Demand | None:
    return db.query(models.Demand).filter_by(id=demand_id).first()


def get_demands(
    db: Session, skip: int = 0, limit: int = 100
) -> list[models.Demand]:
    return (
        db.query(models.Demand)
        .order_by(_PRIORIDADE.desc(), models.Demand.data_criacao.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


def get_demands_filtered(
    db: Session,
    status: str | None = None,
    solicitante: str | None = None,
    impacto: int | None = None,
    skip: int = 0,
    limit: int = 100,
) -> list[models.Demand]:
    query = db.query(models.Demand)

    if status is not None:
        query = query.filter(models.Demand.status == status)
    if solicitante is not None:
        query = query.filter(models.Demand.solicitante.ilike(f"%{solicitante}%"))
    if impacto is not None:
        query = query.filter(models.Demand.impacto == impacto)

    return (
        query.order_by(_PRIORIDADE.desc(), models.Demand.data_criacao.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


def update_demand(
    db: Session, demand_id: int, demand_update: schemas.DemandUpdate
) -> models.Demand | None:
    db_demand = get_demand(db, demand_id)
    if db_demand is None:
        return None

    # exclude_unset: só campos enviados; exclude_none evita sobrescrever com null.
    changes = demand_update.model_dump(exclude_unset=True, exclude_none=True)
    for field, value in changes.items():
        setattr(db_demand, field, value)

    db.commit()
    db.refresh(db_demand)
    return db_demand


def update_status(
    db: Session, demand_id: int, new_status: str
) -> models.Demand | None:
    if new_status not in VALID_STATUSES:
        raise ValueError(
            f"status inválido: {new_status!r}. "
            f"Válidos: {', '.join(VALID_STATUSES)}"
        )

    db_demand = get_demand(db, demand_id)
    if db_demand is None:
        return None

    db_demand.status = new_status
    db.commit()
    db.refresh(db_demand)
    return db_demand


def delete_demand(db: Session, demand_id: int) -> bool:
    db_demand = get_demand(db, demand_id)
    if db_demand is None:
        return False

    db.delete(db_demand)
    db.commit()
    return True


def get_summary(db: Session) -> schemas.DemandSummary:
    rows = db.execute(
        select(models.Demand.status, func.count(models.Demand.id)).group_by(
            models.Demand.status
        )
    ).all()
    counts = {status: count for status, count in rows}
    return schemas.DemandSummary(
        total=sum(counts.values()),
        pendentes=counts.get(STATUS_PENDENTE, 0),
        em_andamento=counts.get(STATUS_EM_ANDAMENTO, 0),
        concluidas=counts.get(STATUS_CONCLUIDA, 0),
    )
