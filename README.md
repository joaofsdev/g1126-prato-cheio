# Prato Cheio — Code4Food

[![CI](https://github.com/joaofsdev/g1126-prato-cheio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/joaofsdev/g1126-prato-cheio/actions/workflows/ci.yml)

Projeto da disciplina **Análise, Projeto e Desenvolvimento Ágil**.
Conecta doadores de alimentos excedentes a ONGs, antes que a comida se perca.

> Este repositório é a base do produto que evolui nas três unidades:
> walking skeleton (U1) → incremento guiado pelo projeto (U2) → produto refatorado (U3).

**Integração (Unidade 3):** [validação com evidências](docs/validacao.md) ·
[roteiro da demo](docs/roteiro-demo.md) · [retrospectiva](docs/retrospectiva.md) ·
[guia de integração contínua](docs/integracao-continua.md) · [evidências](docs/evidencias/)

## Integrantes
- Joao Francisco da Silva — @joaofsdev
- William Vodzinsky — @vodzinskylila
- Pedro Israel — @p33drinho
- Caio Rosa — @caiorosa31
- Iago Koch — @iagokoch
- Patrick Gusmão @patrickgusmao10

## Como rodar

Requisitos: **Node.js 22.13 ou superior** e **Docker** (com Docker Compose) para o PostgreSQL.

> Esta é a **stack preferencial** da disciplina. Se o seu grupo optar por outra, registre o ADR de justificativa e garanta os mesmos compromissos: repositório público com CI verde, rota de saúde, testes por um comando, os três comandos documentados aqui no README e banco relacional migrado para PostgreSQL na Unidade 3.

### Sistema completo com Docker (aplicação + PostgreSQL)

```bash
cp .env.example .env             # só na primeira vez (no Windows: copy .env.example .env)
docker compose up -d --build     # sobe o banco, o banco de testes e a aplicação
docker compose ps                # os três serviços devem aparecer como (healthy)
```

A aplicação fica em http://localhost:3000 e aplica as migrations sozinha ao subir. Ela só
inicia depois que o `db` responde (healthcheck). Usuário, senha e portas vêm do `.env`.

### Dados de exemplo (seed)

```bash
docker compose exec app node scripts/seed.js            # dentro do contêiner
npm run seed                                            # ou pelo Node, no banco de DATABASE_URL
npm run seed -- --limpar                                # APAGA todas as doações e recria os exemplos
```

Insere 8 doações **fictícias** (`scripts/seed.js`), com datas relativas a hoje: 5 disponíveis
(pão, sopa, frutas, arroz, feijão), 1 aceita (iogurte, "ONG Esperança"), 1 retirada (marmitas,
motorista "Carlos Pereira") e 1 **vencida** (leite, ontem), que não aparece na lista (Regra 1).
Sem `--limpar`, só insere se a tabela estiver vazia. Não há login: o sistema não tem autenticação,
então não existe usuário de teste.

### Testes de ponta a ponta (Playwright)

Rodam pela interface contra o sistema **no ar** (`docker compose up` + seed), numa pasta separada
com as próprias dependências:

```bash
cd e2e
npm ci                                   # só na primeira vez
npx playwright install chromium          # só na primeira vez (rede com proxy: NODE_OPTIONS=--use-system-ca)
npx playwright test                      # BASE_URL=http://outro:3000 para outro endereço
npm run relatorio                        # abre o relatório HTML (docs/evidencias/playwright-report/)
```

Os prints de cada passo vão para `docs/evidencias/prints/`. Para rodar os mesmos cenários pela API
com `curl` e guardar as respostas: `bash scripts/evidencias-api.sh` (grava em
`docs/evidencias/api-cenarios-AAAAMMDD-HHMMSS.txt`).

### Resumo: como rodar cada tipo de teste

| Teste | Comando | Precisa de |
|---|---|---|
| Unitários + integração (82, PostgreSQL real) | `npm test` | `docker compose up -d db-teste` |
| Só os cenários de integração (C1, C2, ERRO-01, ERRO-02) | `npx vitest run tests/integracao.test.js` | `db-teste` |
| Pela interface (Playwright, 6) | `cd e2e && npx playwright test` | sistema no ar + seed |
| Pela API no sistema no ar (curl) | `bash scripts/evidencias-api.sh` | sistema no ar |

Tudo isso também roda no CI a cada PR. Os resultados e prints de cada cenário estão em
[`docs/validacao.md`](docs/validacao.md).

### Desenvolvimento (aplicação rodando no Node, bancos no Docker)

```bash
npm install                      # só na primeira vez
cp .env.example .env             # só na primeira vez (no Windows: copy .env.example .env)
docker compose up -d db db-teste # só os bancos: desenvolvimento (5432) e testes (5433)
npm run db:migrar      # aplica as migrations de migrations/ no banco de DATABASE_URL
npm start              # sobe em http://localhost:3000
npm test               # roda os testes contra o PostgreSQL de testes
npm run test:cobertura # testes + relatório de cobertura (texto no terminal e coverage/index.html)
npm run dev            # sobe recarregando a cada alteração
```

`npm start`, `npm run dev` e `npm run db:migrar` leem o `.env` automaticamente. O servidor também
aplica as migrations pendentes ao subir.

Os testes usam o banco **`db-teste`** (em memória no contêiner), então não sujam o banco de
desenvolvimento. Para apontar os testes para outro PostgreSQL, defina `TEST_DATABASE_URL`.

> **Porta 5432 ocupada?** (outro PostgreSQL na máquina) Defina `DB_PORTA=5434` no `.env` e ajuste a
> porta em `DATABASE_URL`. O mesmo vale para os testes com `DB_TESTE_PORTA` e `TEST_DATABASE_URL`.

### Variáveis de ambiente

| Variável | Para que serve | Padrão |
|---|---|---|
| `DATABASE_URL` | banco usado pela aplicação | obrigatória (ver `.env.example`) |
| `TEST_DATABASE_URL` | banco usado por `npm test` | `postgres://pratocheio:pratocheio@localhost:5433/pratocheio_teste` |
| `PORT` | porta HTTP | `3000` |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | credenciais dos bancos do `docker-compose.yml` (só para desenvolvimento) | `pratocheio` / `pratocheio` / `pratocheio` |
| `DB_PORTA` / `DB_TESTE_PORTA` / `APP_PORTA` | portas no host do `docker-compose.yml` | `5432` / `5433` / `3000` |

### Trouxe dados do SQLite da Unidade 1?

```bash
npm run db:migrar-dados-sqlite -- dados.sqlite
```

Copia as doações do arquivo SQLite para o PostgreSQL (banco vazio), preservando ids, status, ONG e
os instantes de publicação e aceite. É tudo-ou-nada: se algo falhar, nada é gravado.

## O banco: de SQLite para PostgreSQL

| Unidade | Banco | O que precisa instalar |
|---|---|---|
| 1 — Análise | SQLite (`node:sqlite`, embutido) | nada além do Node |
| 2 — Projeto | SQLite | nada |
| 3 — Construção | **PostgreSQL 16** (atual) | Docker (`docker compose up -d`) |

A decisão e os trade-offs estão no **[ADR 0002](docs/adr/0002-migracao-sqlite-para-postgresql.md)**.
Em resumo:

- **Só `src/db.js` conhece o driver** (`pg`). O resto recebe um objeto `db` com
  `query(sql, valores)` → `{ rows, alteradas }`, o mesmo contrato da Unidade 1 — os 16 testes que já
  existiam passaram sem alteração depois da troca.
- **Todo o SQL fica em `src/repositorio.js`**, com parâmetros `$1, $2…` (nada de concatenar valores).
- **Schema versionado** em `migrations/` (`001_…sql`, `002_…sql`), aplicado por `src/migrar.js` e
  registrado na tabela `schema_migrations`. Migration já integrada não se edita: mudança vira arquivo novo.
- Diferenças de dialeto tratadas: `AUTOINCREMENT` → `GENERATED ALWAYS AS IDENTITY`, `TEXT` → `DATE` /
  `TIMESTAMPTZ`, `datetime('now')` → `now()`, `?` → `$1`, fuso fixado em `America/Sao_Paulo`.
- **Banco fora do ar → HTTP 503** com mensagem clara (`src/erros.js`), em vez de um 500 genérico.

## Estrutura

```
src/server.js        entrypoint (npm start)
src/app.js           rotas da API e tratamento de erros
src/doacoes.js       regras de negócio
src/repositorio.js   acesso ao banco (todo o SQL)
src/db.js            conexão com o PostgreSQL (único arquivo que conhece o driver)
src/migrar.js        aplica as migrations pendentes
src/erros.js         erros da aplicação com o status HTTP de cada um
migrations/          schema versionado (.sql)
scripts/             db:migrar, seed, evidências via curl e cópia de dados do SQLite
e2e/                 testes de ponta a ponta pela interface (Playwright, dependências próprias)
public/index.html    interface (funciona no celular)
tests/               testes automatizados (Vitest + supertest)
docker-compose.yml   PostgreSQL de desenvolvimento e de testes + a aplicação (serviço app)
Dockerfile           imagem da aplicação usada pelo serviço app
docs/analise.md      documento de análise   (Trabalho 1)
docs/projeto.md      documento de projeto   (Trabalho 2)
docs/adr/            decisões arquiteturais (Trabalho 2)
docs/validacao.md    validação, cenários de integração e evidências (Trabalho 3)
docs/refatoracoes.md refatorações feitas    (Trabalho 3)
docs/roteiro-demo.md roteiro da demo        (Trabalho 3; docs/demo.md aponta para ele)
docs/retrospectiva.md         retrospectiva da integração (Unidade 3)
docs/integracao-continua.md   CI, PR, merge, conflito, testes de integração e e2e
docs/evidencias/     prints do Playwright, relatório HTML e saídas reais dos testes
docs/retrospectivas/ retrospectiva de cada iteração
.github/workflows/   pipeline de CI (com PostgreSQL)
```

## Como trabalhar (fluxo de Pull Request)

A partir da Unidade 2, **nada entra direto na `main`**:

```bash
git checkout -b historia/ong-aceita-doacao
# ... implementa, escreve o teste, roda npm test ...
git commit -m "ONG aceita uma doação e ela sai da lista"
git push -u origin historia/ong-aceita-doacao
```

Abra o Pull Request no GitHub, preencha o template, espere o **CI ficar verde** e
peça a revisão de **outro integrante**. Só então faça o merge.

## Definição de Pronto (Definition of Done — DoD)

Uma história de usuário será considerada pronta pelo grupo quando atender aos seguintes critérios:

- [ ] **Critérios de aceitação:** todos os critérios definidos para a história foram implementados e validados.
- [ ] **Funcionalidade:** a implementação foi testada manualmente, apresentando o comportamento esperado.
- [ ] **Testes automatizados:** os testes necessários foram implementados e a suíte completa foi executada com sucesso (`npm test`).
- [ ] **Qualidade do código:** as alterações seguem a estrutura e os padrões existentes no projeto, sem comprometer funcionalidades anteriores.
- [ ] **Documentação:** a história, suas regras de negócio e eventuais alterações técnicas foram registradas na documentação do projeto.
- [ ] **Banco de dados:** quando houver alterações no schema, elas foram versionadas por migrations e validadas no PostgreSQL.
- [ ] **Controle de versão:** as alterações foram registradas em commits organizados, dentro de uma branch específica.
- [ ] **Revisão de código:** o Pull Request foi revisado e aprovado por pelo menos outro integrante do grupo.
- [ ] **Integração contínua:** o pipeline de CI do GitHub Actions foi executado com sucesso.
- [ ] **Uso de IA:** quando utilizada, a participação da IA foi documentada no Pull Request, indicando o que foi mantido, o que foi alterado e as justificativas.
- [ ] **Integração:** a história foi integrada à branch `main` somente após a aprovação da revisão e a confirmação do CI verde.

A história somente será considerada **concluída** quando todos os critérios aplicáveis forem atendidos. Itens não aplicáveis, como alterações no banco de dados, devem ser identificados e justificados no Pull Request.

## Análise (Unidade 1)

Toda a análise — problema, stakeholders, regras de negócio, conflito de prioridade,
histórias, critérios de aceite, riscos e hipótese — está em **[docs/analise.md](docs/analise.md)**.
Ele é a fonte oficial: se algo aqui divergir, vale o que está lá.

## O que já está pronto e o que falta

**Pronto (Trabalho 1 — walking skeleton):** a História 0 funciona de ponta a ponta —
**um doador publica uma doação → uma ONG vê a doação → a ONG a aceita e ela sai da lista.**

**Pronto (Atividade 2 — História 5):** a Vigilância Sanitária consulta o registro completo de uma
doação pelo número (`GET /api/doacoes/:id`), em qualquer status — inclusive depois de aceita, quando
ela já saiu da lista. Testes em `tests/rastreio.test.js`.

| Camada | Arquivo | O que faz |
|---|---|---|
| Rotas | `src/app.js` | `GET /api/saude`, `GET /api/doacoes`, `POST /api/doacoes`, `GET /api/doacoes/:id`, `POST /api/doacoes/:id/aceitar`, `POST /api/doacoes/:id/retirar` |
| Regras | `src/doacoes.js` | valida os campos obrigatórios (validade em `AAAA-MM-DD`, não no passado), exige a ONG no aceite e o motorista na retirada |
| SQL | `src/repositorio.js` | aceite e retirada com `UPDATE` atômico (impede dois aceites ou duas retiradas da mesma doação) |
| Banco | `src/db.js` + `migrations/` | PostgreSQL; schema com `criada_em` e `aceita_em` (medição do tempo até o aceite), `motorista` e `retirada_em` |
| Testes | `tests/` | um teste por critério de aceite e por RNF, marcado com o código (`[0.3b]`, `[6c]`, `[RNF3]`…) |

Códigos de resposta: `201` publicada · `400` dados inválidos, ONG ou motorista ausente ·
`404` doação inexistente · `409` doação já aceita por outra ONG, vencida, ainda não aceita (na retirada)
ou já retirada · `503` banco fora do ar.

**Pronto (Atividade 2 — História 6 / Regra 1):** doação vencida não aparece na lista, não pode ser
aceita (`409`) e não pode ser publicada com validade no passado (`400`). "Hoje" segue o fuso de
São Paulo, na aplicação (`src/datas.js`) e no banco (`CURRENT_DATE`). Testes em `tests/vencidas.test.js`.

**Pronto (História 8 — confirmar retirada):** o motorista voluntário confirma a retirada de uma doação
aceita (`POST /api/doacoes/:id/retirar`), informando seu nome. A doação passa a `retirada`, com
`motorista` e `retirada_em` registrados. Só uma doação `aceita` pode ser retirada, e uma segunda
confirmação, mesmo simultânea, é recusada (`409`). Testes em `tests/retirada.test.js`; schema em
`migrations/002_adiciona_confirmacao_retirada.sql`.

**Pronto (História 9 — filtrar doações por tipo de alimento, PR #13):** a ONG pode pesquisar
as doações disponíveis pelo tipo de alimento diretamente na interface. A filtragem ocorre
em tempo real, aceita correspondências parciais e ignora diferenças entre letras maiúsculas
e minúsculas. Quando não há resultados, uma mensagem informativa é apresentada. Ao limpar
o campo, a listagem completa é restaurada. A lógica fica em `public/filtro.js`; critérios 9a–9d em
`docs/projeto.md`; testes em `tests/filtro-doacoes.test.js` e no cenário e2e C1.

**Falta (limites conhecidos, registrados em `docs/analise.md`):**
- sem autenticação: qualquer pessoa pode aceitar em nome de qualquer ONG;
- o que acontece quando a ONG aceita e não retira ainda não foi decidido (regra ausente — decide a Marta);
- uso pelo celular com conexão instável ainda não validado (Histórias 4 e 8).

A rastreabilidade entre histórias, critérios, regras, rotas e testes está na seção
**Rastreabilidade** de `docs/analise.md`. Quem fez o quê nesta iteração está em
`docs/retrospectivas/iteracao-1.md`. Histórias, decisões e requisitos não funcionais da Atividade 2
estão em **[docs/projeto.md](docs/projeto.md)**. As decisões arquiteturais estão em `docs/adr/`, e as
três atividades sobre ADRs estão organizadas em [`docs/adr/atividades-adr.md`](docs/adr/atividades-adr.md).

## Uso de IA

A IA pode participar da produção, mas o grupo é responsável por verificar, testar,
corrigir e **defender** o resultado. Registre em cada Pull Request o que foi gerado
com IA e o que vocês alteraram.
