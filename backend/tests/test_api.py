"""Testes de integração da API de demandas.

Cada teste roda contra um banco SQLite em memória isolado, injetado no lugar
da dependency `get_db` da aplicação. Assim os testes não tocam o banco real
(`database.db`) e partem sempre de um estado limpo.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app


@pytest.fixture
def test_db():
    """Cria um banco em memória, entrega uma sessão e limpa ao final."""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,  # mantém a mesma conexão -> o :memory: persiste
    )
    TestingSessionLocal = sessionmaker(
        bind=engine, autocommit=False, autoflush=False
    )
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture
def client(test_db):
    """TestClient com a dependency `get_db` apontando para o banco de teste."""

    def override_get_db():
        yield test_db

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def _payload(**overrides):
    base = {
        "titulo": "Nova funcionalidade",
        "descricao": "Descrição da demanda",
        "solicitante": "Diego",
        "impacto": 3,
        "urgencia": 2,
    }
    base.update(overrides)
    return base


def _create(client, **overrides):
    resp = client.post("/api/demands", json=_payload(**overrides))
    assert resp.status_code == 201, resp.text
    return resp.json()


def test_create_demand_valid(client):
    resp = client.post("/api/demands", json=_payload(impacto=5, urgencia=5))
    assert resp.status_code == 201
    body = resp.json()
    assert body["id"] > 0
    assert body["status"] == "Pendente"
    assert body["prioridade"] == 15  # calculada no servidor


def test_create_demand_invalid(client):
    # Título vazio viola a validação (min 3 caracteres) -> 422.
    resp = client.post("/api/demands", json=_payload(titulo=""))
    assert resp.status_code == 422


def test_list_demands(client):
    _create(client, titulo="Baixa prioridade", impacto=1, urgencia=1)  # 3
    _create(client, titulo="Alta prioridade", impacto=5, urgencia=5)   # 15
    _create(client, titulo="Media prioridade", impacto=3, urgencia=2)  # 8

    resp = client.get("/api/demands")
    assert resp.status_code == 200
    prioridades = [d["prioridade"] for d in resp.json()]
    assert prioridades == [15, 8, 3]  # ordenado do maior para o menor


def test_get_demand(client):
    created = _create(client)
    resp = client.get(f"/api/demands/{created['id']}")
    assert resp.status_code == 200
    assert resp.json()["id"] == created["id"]


def test_get_demand_not_found(client):
    resp = client.get("/api/demands/999")
    assert resp.status_code == 404


def test_update_status(client):
    created = _create(client)
    resp = client.patch(
        f"/api/demands/{created['id']}/status",
        json={"status": "Em andamento"},
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "Em andamento"


def test_update_status_invalid(client):
    created = _create(client)
    resp = client.patch(
        f"/api/demands/{created['id']}/status",
        json={"status": "Inexistente"},
    )
    assert resp.status_code == 422


def test_delete_demand(client):
    created = _create(client)
    resp = client.delete(f"/api/demands/{created['id']}")
    assert resp.status_code == 204
    # Após remover, consultar retorna 404.
    assert client.get(f"/api/demands/{created['id']}").status_code == 404
