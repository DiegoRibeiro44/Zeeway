# Painel de Demandas de Produto - Zeeway

## 📋 Descrição da Solução

Aplicação web full-stack para uma equipe de produto **registrar, organizar e priorizar demandas** de novas funcionalidades. Cada demanda recebe uma pontuação de prioridade calculada no servidor — `Prioridade = (Impacto × 2) + Urgência` — e a listagem é ordenada automaticamente da maior para a menor prioridade. O objetivo é entregar um fluxo funcional de ponta a ponta, com regras de negócio concentradas no back-end e uma interface clara e responsiva.

## 🛠️ Tecnologias Utilizadas

**Backend:**
- FastAPI 0.104.1
- SQLAlchemy 2.0
- SQLite (desenvolvimento)
- Pydantic 2.5 (validação)
- pytest (testes)

**Frontend:**
- Next.js 16
- React 19
- TypeScript 5
- Tailwind CSS 4
- Axios
- Zod 4 (validação)

**DevOps:**
- Docker & Docker Compose
- Git

## 🚀 Instalação e Execução Local

### Pré-requisitos
- Node.js 20.9+ (exigido pelo Next.js 16)
- Python 3.10, 3.11 ou 3.12 (o código não roda no 3.9, e as versões fixadas em `requirements.txt` não instalam no 3.13)
- pip e npm
- Git

### Backend

1. Navegue até `backend/`:
   ```bash
   cd backend
   ```

2. Crie um ambiente virtual:
   ```bash
   python -m venv venv
   source venv/bin/activate  # Linux/Mac
   venv\Scripts\activate     # Windows
   ```

3. Instale dependências:
   ```bash
   pip install -r requirements.txt
   ```

4. Execute os testes:
   ```bash
   pytest tests/ -v
   ```

5. Inicie a aplicação:
   ```bash
   python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

   A API estará disponível em: http://localhost:8000
   Documentação interativa: http://localhost:8000/docs

> O CORS aceita apenas as origens de `CORS_ORIGINS` (separadas por vírgula, padrão `http://localhost:3000`). Se o frontend rodar em outro endereço ou porta, ajuste a variável no ambiente ou em `backend/.env` (modelo em `backend/.env.example`).

### Frontend

1. Navegue até `frontend/`:
   ```bash
   cd frontend
   ```

2. Instale dependências:
   ```bash
   npm install
   ```

3. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```

   A aplicação estará disponível em: http://localhost:3000

> O frontend lê a URL da API de `NEXT_PUBLIC_API_URL` (padrão `http://localhost:8000`).

### Com Docker Compose

Na raiz do projeto:
```bash
docker-compose up
```

Isso inicia backend (8000) e frontend (3000) simultaneamente. O SQLite é persistido em `backend/database.db` via volume.

## 📁 Estrutura do Projeto

```
zeeway-demands/
├── backend/
│   ├── app/
│   │   ├── main.py          # Aplicação FastAPI + CORS
│   │   ├── config.py        # Settings via variáveis de ambiente
│   │   ├── database.py      # Setup SQLAlchemy / session
│   │   ├── models.py        # Modelo ORM Demand
│   │   ├── schemas.py       # Validação Pydantic
│   │   ├── crud.py          # Operações CRUD + regras de negócio
│   │   └── api/
│   │       └── demands.py   # Endpoints REST
│   ├── tests/
│   │   ├── test_priority.py # Testes da regra de prioridade
│   │   ├── test_api.py      # Testes de integração dos endpoints
│   │   └── test_cors.py     # Testes da configuração de CORS
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx      # Página principal
│   │   │   └── layout.tsx    # Layout
│   │   ├── components/       # Componentes React
│   │   └── lib/
│   │       ├── api.ts        # Cliente API (axios)
│   │       └── types.ts      # Tipos TypeScript
│   ├── package.json
│   ├── Dockerfile
│   └── tsconfig.json
├── docker-compose.yml
├── .gitignore
└── README.md
```

## 🎯 Funcionalidades Implementadas

✅ Listagem de demandas ordenadas por prioridade
✅ Cadastro de novas demandas com validação
✅ Atualização de status (Pendente → Em andamento → Concluída/Cancelada)
✅ Filtros por status, solicitante e impacto
✅ Resumo visual (total, pendentes, em andamento, concluídas)
✅ Persistência em banco de dados
✅ Validação no front-end e back-end
✅ Tratamento de erros e edge cases
✅ Responsividade (mobile, tablet, desktop)
✅ Testes unitários e de integração
✅ Documentação interativa da API (Swagger)

## 🏗️ Decisões Técnicas

### Por que FastAPI?
- Framework moderno e rápido
- Validação automática com Pydantic
- Documentação interativa (OpenAPI/Swagger)
- Suporte nativo a async/await
- Fácil de testar

### Por que SQLite em desenvolvimento?
- Zero configuração
- Arquivo local (`database.db`)
- Perfeito para prototipagem
- Facilitador para documentação: converter para PostgreSQL é trivial (apenas alterar `DATABASE_URL`)

### Por que Next.js?
- Framework React full-stack
- App Router moderno
- Otimizações automáticas
- Fácil deployment

### Cálculo de Prioridade
- `Prioridade = (Impacto × 2) + Urgência`
- Calculada no back-end, retornada junto com os dados
- **NÃO** persistida em banco (sempre recalculada e usada como expressão de ordenação no SQL)
- Garante consistência e facilita mudanças futuras na fórmula

### Separação de responsabilidades (back-end)
- `models.py` (ORM + validação de domínio) · `schemas.py` (contratos de entrada/saída) · `crud.py` (regras e acesso a dados) · `api/demands.py` (rotas HTTP). Regras de negócio ficam fora da camada de transporte.

## ⚠️ Limitações Conhecidas

- Sem autenticação ou autorização de usuários
- Sem histórico de alterações de demandas
- Paginação disponível na API (`skip`/`limit`), mas sem controle na interface — a UI carrega até 100 demandas
- Sem busca por título/descrição (a busca atual é apenas por solicitante)
- Sem notificações em tempo real
- Sem export (CSV/PDF)

## 🚀 Melhorias Futuras

Com mais tempo, seria implementado:
- Autenticação com JWT e roles (admin, product manager)
- Histórico de alterações com timestamps
- Busca full-text por título e descrição
- Paginação com cursor-based e controle de UI
- Gráficos de evolução (demandas por status ao longo do tempo)
- Atribuição de demandas a membros da equipe
- Notificações (email, Slack)
- Export em CSV e PDF
- WebSocket para atualizações em tempo real
- Rate limiting e caching

## 🤖 Ferramentas de IA Utilizadas

**Claude Code (via Claude.ai)**

Áreas onde a IA ajudou:
1. **Setup inicial:** Scaffolding de estrutura de pastas e configuração de dependências
2. **Modelos e CRUD:** Implementação do SQLAlchemy ORM e operações de banco
3. **Validações:** Schemas Pydantic com validadores customizados
4. **Componentes React:** Estrutura de componentes, hooks, estados
5. **Tratamento de erros:** Sistema de toast e tratamento de erros HTTP
6. **Responsividade:** Classes Tailwind e breakpoints

**Como foi validado:**
- Testes manuais em diferentes resoluções e navegadores
- Execução de testes unitários (`pytest`)
- Validação de tipos TypeScript (`tsc --noEmit`)
- Code review visual de componentes críticos
- Testes de API via Swagger UI

O código gerado foi revisado linha a linha, com ajustes para manter coerência com as regras de negócio e padrões do projeto.

## ⏱️ Tempo Dedicado

- **Setup inicial:** 15 minutos
- **Backend (API + CRUD + validação):** 40 minutos
- **Testes:** 15 minutos
- **Frontend (componentes + página):** 35 minutos
- **Polimento (responsividade, erros):** 20 minutos
- **Documentação (README, comentários):** 15 minutos

**Total: ~2h 20min**

---
