"""Testes da configuração de CORS."""

import pytest
from fastapi.testclient import TestClient

from app.config import Settings, settings
from app.main import app


def test_origem_padrao(monkeypatch):
    monkeypatch.delenv("CORS_ORIGINS", raising=False)
    assert Settings(_env_file=None).cors_origins_list == ["http://localhost:3000"]


def test_origens_lidas_do_ambiente(monkeypatch):
    monkeypatch.setenv("CORS_ORIGINS", "http://a.test, https://b.test,")
    assert Settings(_env_file=None).cors_origins_list == [
        "http://a.test",
        "https://b.test",
    ]


@pytest.mark.parametrize("permitida", [True, False])
def test_preflight_so_libera_origem_configurada(permitida):
    origem = settings.cors_origins_list[0] if permitida else "http://outra.test"
    resposta = TestClient(app).options(
        "/api/demands",
        headers={"Origin": origem, "Access-Control-Request-Method": "POST"},
    )

    esperado = origem if permitida else None
    assert resposta.headers.get("access-control-allow-origin") == esperado
    assert "access-control-allow-credentials" not in resposta.headers
