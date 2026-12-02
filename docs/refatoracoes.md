# Refatorações — Prato Cheio

*Trabalho 3 · uma seção por refatoração · o que importa é o motivo e a evidência*

## Refatoração 1 — Migração de SQLite para PostgreSQL

- **Motivo:** exigência da Unidade 3, concorrência real no aceite (Regra 2) e tipos de data para a
  Regra 1 — ver [ADR 0002](adr/0002-migracao-sqlite-para-postgresql.md).
- **O que mudou:**
  - `src/db.js`: pool do driver `pg` no lugar do `node:sqlite`; traduz falha de conexão em 503.
  - `migrations/001_cria_tabela_doacoes.sql` + `src/migrar.js`: schema versionado (antes era
    `CREATE TABLE` dentro do código).
  - `src/repositorio.js`: marcadores `$1…`, `now()`; passa a receber o `db` por parâmetro.
  - `src/doacoes.js` e `src/app.js`: erros tipados (`src/erros.js`) e injeção de dependência;
    `validade` validada como data `AAAA-MM-DD`.
  - `docker-compose.yml`, `.env.example`, `vitest.config.js`, CI com service do PostgreSQL.
- **O que NÃO mudou:** as rotas, os códigos HTTP já existentes, as regras de negócio e o arquivo
  `tests/doacoes.test.js` (nenhuma linha alterada).
- **Evidência de que o comportamento se manteve:**
  - testes antes da mudança (SQLite): **16 passando**
  - testes depois da mudança (PostgreSQL): **os mesmos 16 passando**, + 11 novos da migração (27 no total)
  - link da execução do CI verde (PR #5): https://github.com/joaofsdev/g1126-prato-cheio/actions/runs/38940991473

## Refatoração 2 — Filtro da História 9 extraído para um módulo

- **Cheiro de código atacado:** teste acoplado ao texto do HTML. O teste da H9 procurava trechos do
  `index.html` com `indexOf` e os executava com `new Function`.
- **Qual dor concreta isso resolvia:** qualquer mudança no HTML (até um `data-testid`) quebrava o
  teste, e o código testado não era o mesmo objeto que a página executava.
- **O que mudou (PR #15):** a lógica foi para `public/filtro.js` (`filtrarPorTipo`), que a página e o
  teste importam. Um teste novo confere que a página usa o módulo. O filtro entrou na cobertura.
- **Evidência (testes verdes antes e depois):** os 5 testes da H9 passaram antes e depois, sem mudar
  as asserções (77 → 78 testes, +1 da verificação do módulo); CI verde:
  https://github.com/joaofsdev/g1126-prato-cheio/actions/runs/46874030476

---

**Limitações e o que ficou de fora:** (o que vocês viram e decidiram não refatorar, e por quê)
