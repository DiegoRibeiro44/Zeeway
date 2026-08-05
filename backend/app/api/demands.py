from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app import crud, schemas
from app.database import get_db
from app.schemas import DemandStatusLiteral

router = APIRouter(prefix="/demands", tags=["demands"])


@router.get("", response_model=list[schemas.DemandResponse])
def list_demands(
    status_filter: DemandStatusLiteral | None = Query(None, alias="status"),
    solicitante: str | None = Query(None),
    impacto: int | None = Query(None, ge=1, le=5),
    db: Session = Depends(get_db),
):
    return crud.get_demands_filtered(
        db, status=status_filter, solicitante=solicitante, impacto=impacto
    )


@router.get("/summary", response_model=schemas.DemandSummary)
def get_summary(db: Session = Depends(get_db)):
    return crud.get_summary(db)


@router.post(
    "", response_model=schemas.DemandResponse, status_code=status.HTTP_201_CREATED
)
def create_demand(demand: schemas.DemandCreate, db: Session = Depends(get_db)):
    return crud.create_demand(db, demand)


@router.get("/{demand_id}", response_model=schemas.DemandResponse)
def get_demand(demand_id: int, db: Session = Depends(get_db)):
    demand = crud.get_demand(db, demand_id)
    if demand is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Demanda não encontrada"
        )
    return demand


@router.put("/{demand_id}", response_model=schemas.DemandResponse)
def update_demand(
    demand_id: int,
    demand_update: schemas.DemandUpdate,
    db: Session = Depends(get_db),
):
    demand = crud.update_demand(db, demand_id, demand_update)
    if demand is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Demanda não encontrada"
        )
    return demand


@router.patch("/{demand_id}/status", response_model=schemas.DemandResponse)
def update_status(
    demand_id: int,
    data: schemas.DemandStatusUpdate,
    db: Session = Depends(get_db),
):
    demand = crud.update_status(db, demand_id, data.status)
    if demand is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Demanda não encontrada"
        )
    return demand


@router.delete("/{demand_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_demand(demand_id: int, db: Session = Depends(get_db)):
    deleted = crud.delete_demand(db, demand_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Demanda não encontrada"
        )
