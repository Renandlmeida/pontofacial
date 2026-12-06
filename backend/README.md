# PontoFacial API — Django + Django Ninja

Backend da plataforma de ponto biométrico. Documentação interativa (Swagger) em `/api/docs`.

## Stack

- **Django 6 + Django Ninja** — API REST modular com schemas Pydantic
- **PostgreSQL 16** — produção (`DB_ENGINE=postgres`); `DB_ENGINE=sqlite` para dev local
- **JWT** — `djangorestframework-simplejwt`; dois papéis: `admin` (staff) e `funcionario`

## Estrutura

```
backend/
├── config/          # settings, urls (NinjaAPI), wsgi/asgi
├── common/          # auth JWT compartilhada (AdminAuth, FuncionarioAuth, AnyAuth) + rotas /auth
├── funcionarios/    # modelo Funcionario + CRUD /funcionarios
└── ponto/           # Employee (biometria/código) + Punch + matching facial (numpy)
```

## Quickstart (dev local, sqlite)

```bash
cd backend
python -m venv .venv && .venv\Scripts\activate   # Windows
pip install -r requirements.txt
cp .env.example .env        # ajuste SECRET_KEY
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Acesse `http://localhost:8000/api/docs`.

## PostgreSQL

```bash
docker compose up -d db      # sobe Postgres na 5432
# configure POSTGRES_* no .env e rode migrate/runserver
# ou suba tudo: docker compose up --build
```

## Autenticação

| Endpoint | Descrição |
|---|---|
| `POST /api/auth/admin` | Login admin `{email, senha}` → JWT (usuário `is_staff`) |
| `POST /api/auth/funcionario` | Login funcionário `{cpf, senha}` → JWT |
| `POST /api/auth/refresh` | Renova access token `{refresh}` |

Envie `Authorization: Bearer <access>` nos endpoints protegidos.

## Módulos

**`/api/auth`** — emissão e refresh de tokens JWT.

**`/api/funcionarios`** (admin) — CRUD de funcionários com CPF único, jornada, tipo de acesso, ativação e senha temporária:

- `GET /api/funcionarios?busca=&departamento=&status=ativo|inativo`
- `POST /api/funcionarios` → retorna `{funcionario, credencial{cpf, senha_temporaria}}`
- `GET|PATCH|DELETE /api/funcionarios/{id}`
- `POST /api/funcionarios/{id}/redefinir-senha` → nova senha temporária

**`/api/employees` e `/api/punches`** (ponto):

- `GET|POST /api/employees`, `DELETE /api/employees/{id}` — admin
- `POST /api/punches {tipo, codigo?, faceDescriptor?, liveness?}` — funcionário ou admin; facial por distância euclidiana (limiar 0,6) com fallback por código
- `GET /api/punches?data=YYYY-MM-DD&de=&ate=` — funcionário ou admin

## Frontend

Aponte `VITE_API_URL=http://localhost:8000/api` no `.env` do frontend para sair do modo mock. Os formatos de request/response foram desenhados para casar com `src/api.js`.
