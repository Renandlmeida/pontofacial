# Sistema de Ponto com Reconhecimento Facial

Frontend em Vue 3 + Vite. O backend é desenvolvido separadamente — este app consome uma API REST.

## Rodando

```bash
npm install
npm run dev
```

Acesse http://localhost:5173

## CPFs válidos para teste
- `529.982.247-25` (CPF válido, fictício)

## Configuração da API

Crie um arquivo `.env` na raiz:

```
VITE_API_URL=http://localhost:3000/api
```

Se `VITE_API_URL` ficar vazio, as chamadas usam caminhos relativos (útil com proxy), mas é
necessário um backend disponível para autenticar e listar dados.

## Contrato da API esperado pelo front

Todos os endpoints retornam JSON. Erros devem retornar `{ "message": "..." }` com status >= 400.

### Funcionários

- `GET /employees` → `[{ id, nome, cargo, codigo, faceDescriptor? }]`
  - `faceDescriptor`: array de 128 números (float) gerado pelo `face-api.js` no front.
- `POST /employees` — body `{ nome, cargo, codigo, faceDescriptor? }` → objeto criado
- `DELETE /employees/:id`

### Registros de ponto

- `POST /punches` — body `{ tipo: "entrada" | "saida", codigo?, faceDescriptor?, liveness? }`
  - O backend deve identificar o profissional por `faceDescriptor` (menor distância euclidiana,
    limiar ~0.6) ou por `codigo`. Retornar `404/400` com `{ message }` se não identificar.
  - `liveness: true` indica que o desafio de vivacidade (piscar/virar a cabeça) foi cumprido
    no front. O backend pode registrar `metodo` como `"facial+liveness"` nesse caso.
  - Resposta esperada: `{ funcionario: {...}, registro: { id, funcionarioId, nome, tipo, metodo: "facial"|"facial+liveness"|"codigo", criadoEm: ISO } }`
- `GET /punches?data=YYYY-MM-DD` → `[{ id, funcionarioId, nome, tipo, metodo, criadoEm }]`
- `GET /punches?de=YYYY-MM-DD&ate=YYYY-MM-DD` → registros do período (usado em Relatórios)

CORS deve permitir a origem do front (ex.: `http://localhost:5173`).

## Estrutura

- `src/api.js` — cliente da API do backend
- `src/face.js` — wrapper do face-api.js (modelos em `public/models`)
- `src/components/Camera.vue` — componente de câmera reutilizável
- `src/pages/` — `Ponto.vue` (bater ponto), `Cadastro.vue`, `Admin.vue`
