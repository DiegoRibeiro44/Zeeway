# Zeeway — Painel de Demandas de Produto

> Placeholder — este README será preenchido ao longo do desenvolvimento.

Aplicação web para registrar, organizar e priorizar demandas de produto.

## Estrutura do repositório

```
.
├── backend/            # API em Python (regras de negócio e persistência)
├── frontend/           # Aplicação Next.js + React + TypeScript
├── docker-compose.yml  # Orquestração local dos serviços
└── README.md
```

## Executando com Docker

Com [Docker](https://www.docker.com/) e Docker Compose instalados, na raiz do projeto:

```bash
docker-compose up --build
```

Isso sobe os dois serviços:

- **Backend** (FastAPI): http://localhost:8000 — docs em http://localhost:8000/docs
- **Frontend** (Next.js): http://localhost:3000

Para parar: `Ctrl+C` e, opcionalmente, `docker-compose down`.

> O backend usa SQLite; o arquivo `database.db` é criado dentro de `backend/`
> (montado como volume), então os dados persistem entre execuções.

## Etapa 2 — Arquitetura

As respostas da etapa teórica ficam em `ARQUITETURA.md` (a ser criado).

<!--
TODO (conteúdo final do README):
1. Descrição da solução
2. Tecnologias utilizadas
3. Instruções de instalação e execução
4. Decisões técnicas relevantes
5. Limitações conhecidas
6. Melhorias que seriam realizadas com mais tempo
7. Ferramentas de IA utilizadas
8. Tempo aproximado dedicado ao desafio
-->
