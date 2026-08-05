"""Testes da regra de cálculo da prioridade.

Prioridade = (impacto * 2) + urgência.

Estes testes exercitam apenas o modelo em memória — sem banco de dados —
já que a prioridade é uma propriedade derivada (`@property`).
"""

import pytest

from app.models import Demand


def _demand(impacto: int, urgencia: int) -> Demand:
    return Demand(
        titulo="Test",
        solicitante="User",
        impacto=impacto,
        urgencia=urgencia,
    )


def test_priority_calculation():
    demand = Demand(titulo="Test", solicitante="User", impacto=5, urgencia=5)
    assert demand.prioridade == 15


@pytest.mark.parametrize(
    "impacto, urgencia, esperado",
    [
        (5, 5, 15),  # máximo
        (1, 1, 3),   # mínimo
        (3, 2, 8),
        (4, 1, 9),
    ],
)
def test_priority_edge_cases(impacto, urgencia, esperado):
    demand = _demand(impacto, urgencia)
    assert demand.prioridade == esperado


def test_priority_formula_weights_impact_double():
    """Impacto pesa o dobro da urgência na fórmula."""
    maior_impacto = _demand(impacto=3, urgencia=1)  # 7
    maior_urgencia = _demand(impacto=1, urgencia=3)  # 5
    assert maior_impacto.prioridade > maior_urgencia.prioridade
