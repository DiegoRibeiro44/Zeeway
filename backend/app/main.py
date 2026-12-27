from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import demands
from app.config import settings
from app.database import Base, engine

# Cria as tabelas no startup (abordagem simples e adequada ao escopo do desafio;
# em produção usaríamos migrations, ex. Alembic).
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Zeeway — Painel de Demandas de Produto",
    version="0.1.0",
)

# CORS restrito às origens configuradas em CORS_ORIGINS (padrão: front local).
# A API não usa cookies nem autenticação, então credenciais ficam desabilitadas.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(demands.router)
app.include_router(demands.summary_router)


@app.get("/health", tags=["health"])
def health_check():
    return {"status": "ok"}
