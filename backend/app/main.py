from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import demands
from app.database import Base, engine

# Cria as tabelas no startup (abordagem simples e adequada ao escopo do desafio;
# em produção usaríamos migrations, ex. Alembic).
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Zeeway — Painel de Demandas de Produto",
    version="0.1.0",
)

# CORS liberado para desenvolvimento local (front Next.js em outra porta).
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(demands.router)
app.include_router(demands.summary_router)


@app.get("/health", tags=["health"])
def health_check():
    return {"status": "ok"}
