from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app import crud, schemas
from app.database import get_db
from app.schemas import DemandStatusLiteral

# Router principal das demandas.
router = APIRouter(prefix="/api/demands", tags=["demands"])

# Router do resumo — prefixo distinto (`/api/summary`), por isso separado.
summary_router = APIRouter(prefix="/api", tags=["summary"])

NOT_FOUND = HTTPException(
    status_code=status.HTTP_404_NOT_FOUND, detail="Demanda não encontrada"
)


@router.post(
    "",
    response_model=schemas.DemandResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_demand(demand: schemas.DemandCreate, db: Session = Depends(get_db)):
    """Cria uma demanda. Erros de validação retornam 422 automaticamente."""
    return crud.create_demand(db, demand)


@router.get("", response_model=list[schemas.DemandResponse])
def list_demands(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    status_filter: DemandStatusLiteral | None = Query(None, alias="status"),
    solicitante: str | None = Query(None),
    impacto: int | None = Query(None, ge=1, le=5),
    db: Session = Depends(get_db),
):
    """Lista demandas ordenadas por prioridade (decrescente), com filtros e paginação."""
    return crud.get_demands_filtered(
        db,
        status=status_filter,
        solicitante=solicitante,
        impacto=impacto,
        skip=skip,
        limit=limit,
    )


@router.get("/{demand_id}", response_model=schemas.DemandResponse)
def get_demand(demand_id: int, db: Session = Depends(get_db)):
    demand = crud.get_demand(db, demand_id)
    if demand is None:
        raise NOT_FOUND
    return demand


@router.patch("/{demand_id}", response_model=schemas.DemandResponse)
def update_demand(
    demand_id: int,
    demand_update: schemas.DemandUpdate,
    db: Session = Depends(get_db),
):
    demand = crud.update_demand(db, demand_id, demand_update)
    if demand is None:
        raise NOT_FOUND
    return demand


@router.patch("/{demand_id}/status", response_model=schemas.DemandResponse)
def update_status(
    demand_id: int,
    data: schemas.DemandStatusUpdate,
    db: Session = Depends(get_db),
):
    demand = crud.update_status(db, demand_id, data.status)
    if demand is None:
        raise NOT_FOUND
    return demand


@router.delete("/{demand_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_demand(demand_id: int, db: Session = Depends(get_db)):
    if not crud.delete_demand(db, demand_id):
        raise NOT_FOUND


@summary_router.get("/summary", response_model=schemas.DemandSummary)
def get_summary(db: Session = Depends(get_db)):
    """Resumo agregado: total, pendentes, em andamento e concluídas."""
    return crud.get_summary(db)
