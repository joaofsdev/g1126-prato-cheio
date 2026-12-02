# Validação — Prato Cheio

*Trabalho 3 · confronto do produto com os critérios de aceite da Unidade 1 (e das histórias que vieram depois)*

Todas as evidências citadas aqui foram geradas por comandos executados de verdade, no dia **02/12/2026**,
a partir da `main` integrada (commit `20b1065`, depois dos PRs #14 a #17).

As evidências complementares do cenário CEL-03 foram geradas na mesma data, na branch `test/validacao-conexao-instavel`, a partir do commit `1586075`, após a integração do PR #19.

Os arquivos estão em
[`docs/evidencias/`](evidencias/):

| Evidência | Arquivo | Como foi gerada |
|---|---|---|
| Serviços no ar (app + PostgreSQL), todos `healthy` | [`docker-compose-ps-20261202-094141.txt`](evidencias/docker-compose-ps-20261202-094141.txt) | `docker compose up -d --build` + seed + `docker compose ps` |
| 82 testes automatizados contra o PostgreSQL real | [`testes-vitest-20261202-094143.txt`](evidencias/testes-vitest-20261202-094143.txt) | `npx vitest run --reporter=verbose` |
| 6 testes pela interface (Playwright) | [`playwright-20261202-094154.txt`](evidencias/playwright-20261202-094154.txt) e [`playwright-report/`](evidencias/playwright-report/index.html) | `cd e2e && npx playwright test` |
| Cenários pela API, com cada requisição e resposta | [`api-cenarios-20261202-094214.txt`](evidencias/api-cenarios-20261202-094214.txt) | `bash scripts/evidencias-api.sh` |
| 16 prints da interface | [`prints/`](evidencias/prints/) | gerados pelo Playwright durante os testes |
| CI verde na `main` (build + testes + e2e) | [run 46877491633](https://github.com/joaofsdev/g1126-prato-cheio/actions/runs/46877491633) | GitHub Actions, push do merge do PR #17 |

Legenda: ✅ Atende · ⚠️ Atende parcialmente · ❌ Não atende.

## Critérios de aceite

Os critérios 0.x e 8x estão em [`analise.md`](analise.md#critérios-de-aceite); 5x, 6x e 9x em
[`projeto.md`](projeto.md). O código entre colchetes é o que aparece no nome do teste.

| Critério | Status | Justificativa | Evidência |
|---|:--:|---|---|
| **0.1a** publicar cria `disponivel` e registra `criada_em` | ✅ | A API devolve 201 com status `disponivel` e `criada_em` preenchido. | `[0.1a]` em `tests/doacoes.test.js`; C1.1 em [`api-cenarios`](evidencias/api-cenarios-20261202-094214.txt); print [C1-03](evidencias/prints/C1-03-doacao-publicada-na-lista.png) |
| **0.1b** campo obrigatório ausente ou quantidade zero → recusa, nada gravado | ✅ | 400 com mensagem do campo; a tabela continua vazia. | `[0.1b]` (3 testes) em `tests/doacoes.test.js` |
| **0.2a** todas as publicadas aparecem | ✅ | A lista traz todas as disponíveis, ordenadas pela validade. | `[0.2a]`; C1 em `tests/integracao.test.js`; print [C1-01](evidencias/prints/C1-01-lista-inicial.png) (5 doações do seed) |
| **0.2b** doação aceita sai da lista | ✅ | O `SELECT` filtra `status = 'disponivel'`. | `[0.2b]`; C1.4 em [`api-cenarios`](evidencias/api-cenarios-20261202-094214.txt); print [C1-05](evidencias/prints/C1-05-aceita-saiu-da-lista.png) |
| **0.3a** aceite com ONG registra `ong` e `aceita_em`; sem ONG é recusado | ✅ | `UPDATE` atômico grava ONG e instante; ONG vazia → 400. | `[0.3a]` (2 testes); print [C1-06](evidencias/prints/C1-06-rastreio-aceita.png) |
| **0.3b** segundo aceite → 409, mantém o primeiro, inclusive simultâneo | ✅ | `UPDATE … WHERE status = 'disponivel'`; zero linhas alteradas → 409. | `[0.3b]` (3 testes, um com dois pedidos ao mesmo tempo); ERRO-01 (API e tela); print [ERRO-01-02](evidencias/prints/ERRO-01-02-mensagem-ja-aceita.png) |
| **5a** rastreio devolve tipo, quantidade, validade, status, `criada_em` | ✅ | `GET /api/doacoes/:id` em qualquer status. | `[5a]` em `tests/rastreio.test.js` |
| **5b** doação aceita mostra ONG e `aceita_em`, mesmo fora da lista | ✅ | | `[5b]` (2 testes); C1 (API e tela) |
| **5c** id inexistente → 404 | ✅ | | `[5c]` |
| **5d** id inválido → 400 sem consultar o banco | ✅ | Validado na rota (`lerId`) antes do banco. | `[5d]` (6 testes, um com banco espião) |
| **6a** vencem hoje ou no futuro → aparecem, a que vence antes primeiro | ✅ | | `[6a]` em `tests/vencidas.test.js`; print [C1-01](evidencias/prints/C1-01-lista-inicial.png) (sopa que vence hoje aparece primeiro) |
| **6b** vencida não aparece | ✅ | `validade >= CURRENT_DATE` no fuso de São Paulo. | `[6b]`; o seed cria "Leite integral" vencido ontem e ele não aparece no print [C1-01](evidencias/prints/C1-01-lista-inicial.png); o e2e C1 confere que nenhuma doação listada está vencida |
| **6c** aceitar vencida → 409 "Doação vencida não pode ser aceita" | ✅ | | `[6c]` (3 testes) |
| **6d** publicar com validade no passado → 400, nada gravado | ✅ | | `[6d]` (2 testes) |
| **8a** retirada de doação aceita → `retirada`, motorista e `retirada_em` | ✅ | `UPDATE … WHERE status = 'aceita'`. | `[8.1]`, `[8.2]`; C2 (API e tela); prints [C2-02](evidencias/prints/C2-02-retirada-confirmada.png), [C2-03](evidencias/prints/C2-03-rastreio-retirada.png) |
| **8b** sem motorista → recusa sem alterar | ✅ | 400. | `[8.3]` |
| **8c** doação fora do status `aceita` → recusa e preserva | ✅ | 409 "Somente doações aceitas podem ter a retirada confirmada". | `[8.7]`; ERRO-02 (API e tela); print [ERRO-02-01](evidencias/prints/ERRO-02-01-mensagem-retirada-sem-aceite.png) |
| **8d** retirada já confirmada → impede duplicado, inclusive simultâneo | ✅ | Os testes existentes validam o bloqueio de retiradas duplicadas, inclusive simultâneas. O CEL-03 complementa essa validação, demonstrando que o reenvio após perda da resposta HTTP retorna 409 e preserva integralmente o registro original. | `[8.8]`, `[8.9]`; CEL-03 em `e2e/tests/celular.spec.ts`; print [CEL-03-02](evidencias/prints/CEL-03-02-reenvio-retirada-ja-confirmada.png) |
| **9a** filtro por parte do tipo de alimento | ✅ | `filtrarPorTipo` em `public/filtro.js`, usado pela página e pelos testes. | `tests/filtro-doacoes.test.js`; e2e C1 passo 3; print [C1-04](evidencias/prints/C1-04-filtro-por-tipo.png) |
| **9b** ignora maiúsculas/minúsculas e espaços nas pontas | ✅ | | `tests/filtro-doacoes.test.js` (2 testes); e2e C1 filtra com "BOLO DE CENOURA" |
| **9c** sem resultado → "Nenhuma doação encontrada." | ✅ | | `tests/filtro-doacoes.test.js`; e2e C1 confere a mensagem na tela |
| **9d** limpar o campo restaura a lista completa | ✅ | | `tests/filtro-doacoes.test.js`; e2e C1 passo 4 |
| **H8 (história)** confirmar a retirada **pelo celular, com conexão instável** | ⚠️ | A confirmação funciona no viewport de celular. Foram simuladas a ausência total de conexão e a perda da resposta HTTP após a gravação da retirada. O reenvio preserva os dados originais. Ainda não houve validação em aparelho físico ou rede móvel real. | CEL-01, CEL-02 e CEL-03 em `e2e/tests/celular.spec.ts`; prints [CEL-01-02](evidencias/prints/CEL-01-02-retirada-confirmada-no-celular.png), [CEL-02-01](evidencias/prints/CEL-02-01-aviso-sem-conexao.png), [CEL-02-02](evidencias/prints/CEL-02-02-reenvio-apos-reconectar.png), [CEL-03-03](evidencias/prints/CEL-03-03-rastreio-retirada-preservada.png) |
| **H4 (história)** motorista confirma a coleta pelo celular | ⚠️ | É a mesma funcionalidade da H8, com o mesmo limite. | Mesmas de H8 |
| **Regra 3** ONG aceita e não retira | ❌ | Regra ausente: depende da decisão da Marta (coordenadora). Não foi implementada de propósito. | [`analise.md` → Regra 3](analise.md#regra-3--o-que-acontece-quando-uma-ong-aceita-e-não-realiza-a-retirada) |
| **Autenticação** (risco da análise) | ❌ | Qualquer pessoa pode aceitar em nome de qualquer ONG. Fora do escopo; por isso não há teste de 401/403. | [`analise.md` → Riscos](analise.md#riscos) |

**Resumo:** 22 critérios ✅, 2 histórias ⚠️ (H4/H8 no celular com conexão instável), 2 itens ❌
documentados (Regra 3 e autenticação).

## Cenários de integração

Os mesmos quatro cenários rodam em três níveis:

1. **API + PostgreSQL real**, automatizado: `tests/integracao.test.js` (entra no `npm test` e no CI);
2. **sistema no ar, com curl**: `scripts/evidencias-api.sh` (confere cada status e grava as respostas);
3. **interface, com Playwright**: `e2e/tests/cenarios-integracao.spec.ts` (prints de cada passo).

Pré-condição comum: `docker compose up -d --build` (db + app `healthy`) e `npm run seed -- --limpar`
(ou `docker compose exec app node scripts/seed.js --limpar`). Não há login: o sistema não tem
autenticação, então não existe usuário de teste.

### C1 — publicar → listar → filtrar → aceitar → sai da lista → rastreio

- **Objetivo:** provar que uma doação publicada chega à ONG, pode ser aceita uma única vez e continua rastreável.
- **Funcionalidades:** H1 (publicar), H2/H6 (listar dentro da validade), H9 (filtro), H0 (aceitar), Regra 2, H5 (rastreio).
- **Passos e resultado:**

| # | Passo | Esperado | Obtido | Status |
|---|---|---|---|:--:|
| 1 | Abrir a página | Lista com as 5 disponíveis do seed, sem a vencida | 5 doações, a que vence hoje primeiro; nenhuma vencida | ✅ |
| 2 | Preencher tipo, quantidade e validade e publicar | 201; a doação aparece na lista; formulário limpo | Apareceu "#9 Bolo de cenoura (lote …) — 3 bolos inteiros (até 2026-12-04)" | ✅ |
| 3 | Filtrar por "BOLO DE CENOURA"; depois "jaca em calda" | Só o bolo; depois "Nenhuma doação encontrada." | Igual ao esperado | ✅ |
| 4 | Informar "ONG Esperança" e aceitar | 200; a doação some da lista | Sumiu; nenhuma mensagem de erro | ✅ |
| 5 | Consultar o rastreio pelo número | status `aceita`, ONG, "Aceita em" preenchido, motorista "—" | Igual ao esperado | ✅ |

- **Evidência:** API → `[C1]` em [`testes-vitest`](evidencias/testes-vitest-20261202-094143.txt) e C1.1–C1.5 em [`api-cenarios`](evidencias/api-cenarios-20261202-094214.txt); tela → [`playwright`](evidencias/playwright-20261202-094154.txt).

| 1. Lista inicial (seed) | 2. Cadastro preenchido | 3. Publicada na lista |
|---|---|---|
| ![Lista inicial com as doações do seed](evidencias/prints/C1-01-lista-inicial.png) | ![Formulário de publicação preenchido](evidencias/prints/C1-02-cadastro-preenchido.png) | ![Doação publicada aparece na lista](evidencias/prints/C1-03-doacao-publicada-na-lista.png) |

| 4. Filtro por tipo | 5. Aceita e fora da lista | 6. Rastreio |
|---|---|---|
| ![Filtro mostra só o bolo](evidencias/prints/C1-04-filtro-por-tipo.png) | ![Doação aceita saiu da lista](evidencias/prints/C1-05-aceita-saiu-da-lista.png) | ![Rastreio com status aceita e a ONG](evidencias/prints/C1-06-rastreio-aceita.png) |

### C2 — publicar → aceitar → confirmar retirada → rastreio

- **Objetivo:** provar o ciclo completo da doação até a coleta, com o histórico preservado.
- **Funcionalidades:** H1, H0, H8 (retirada), H5 (rastreio), H2 (retirada não volta para a lista).

| # | Passo | Esperado | Obtido | Status |
|---|---|---|---|:--:|
| 1 | Publicar e aceitar ("Cozinha Comunitária Vila Nova") | Doação sai da lista | Saiu | ✅ |
| 2 | Informar número e motorista "Maria Souza" e confirmar | "Retirada da doação #N confirmada com sucesso." | Mensagem exibida, sem erro | ✅ |
| 3 | Consultar o rastreio | status `retirada`, ONG, motorista e "Retirada em" preenchidos | Igual ao esperado | ✅ |
| (API) | Instantes | `criada_em ≤ aceita_em ≤ retirada_em` | Conferido em `tests/integracao.test.js` | ✅ |

- **Evidência:** `[C2]` em [`testes-vitest`](evidencias/testes-vitest-20261202-094143.txt); C2.1–C2.4 em [`api-cenarios`](evidencias/api-cenarios-20261202-094214.txt).

| 1. Retirada preenchida | 2. Retirada confirmada | 3. Rastreio da retirada |
|---|---|---|
| ![Formulário de retirada preenchido](evidencias/prints/C2-01-retirada-preenchida.png) | ![Mensagem de retirada confirmada](evidencias/prints/C2-02-retirada-confirmada.png) | ![Rastreio com motorista e horário da retirada](evidencias/prints/C2-03-rastreio-retirada.png) |

### ERRO-01 — segunda ONG tenta aceitar a mesma doação (409)

- **Objetivo:** provar a Regra 2 (exclusividade) quando duas ONGs estão com a página aberta.
- **Funcionalidades:** H0, Regra 2, H5.
- **Passos:** publicar; abrir a página em duas abas; a "ONG Esperança" aceita na primeira; a "ONG Recomeço", na segunda aba (que ainda mostra a doação), clica em Aceitar.
- **Esperado:** HTTP **409** com `{"erro":"Doação já foi aceita por outra ONG"}`; a mensagem aparece na tela; o rastreio mantém a primeira ONG.
- **Obtido:** igual ao esperado (ERRO-01.3 em [`api-cenarios`](evidencias/api-cenarios-20261202-094214.txt): `HTTP 409 {"erro":"Doação já foi aceita por outra ONG"}`; ERRO-01.4: `ong` = "ONG Esperança"). **Status: ✅ passou.**

| 1. Segunda ONG ainda vê a doação | 2. Mensagem de erro na tela |
|---|---|
| ![Segunda aba ainda mostra a doação](evidencias/prints/ERRO-01-01-segunda-ong-ainda-ve-a-doacao.png) | ![Mensagem: Doação já foi aceita por outra ONG](evidencias/prints/ERRO-01-02-mensagem-ja-aceita.png) |

### ERRO-02 — retirada de doação ainda não aceita (409)

- **Objetivo:** provar que a retirada respeita o ciclo de estados (critério 8c).
- **Funcionalidades:** H8, H5, H2.
- **Passos:** publicar; sem aceitar, informar o número e o motorista e confirmar a retirada.
- **Esperado:** HTTP **409** com `{"erro":"Somente doações aceitas podem ter a retirada confirmada"}`; a mensagem aparece na tela; a doação continua `disponivel` e na lista.
- **Obtido:** igual ao esperado (ERRO-02.2 e ERRO-02.3 em [`api-cenarios`](evidencias/api-cenarios-20261202-094214.txt)). **Status: ✅ passou.**

![Mensagem: Somente doações aceitas podem ter a retirada confirmada](evidencias/prints/ERRO-02-01-mensagem-retirada-sem-aceite.png)

### CEL-01 e CEL-02 — motorista no celular e sem conexão (evidência parcial de H4/H8)

- **Objetivo:** mostrar o uso pelo celular e o comportamento quando a conexão cai.
- **Como:** projeto `celular` do Playwright (viewport e user agent do Pixel 7). No CEL-02 a conexão é
  **desligada por completo** (`context.setOffline(true)`) antes de confirmar.
- **Esperado e obtido:** CEL-01, retirada confirmada no celular e rastreio com o motorista. CEL-02, aviso
  "Sem conexão com o servidor. Tente de novo.", a doação continua `aceita` sem motorista, e depois de
  reconectar o mesmo formulário confirma a retirada. **Status: ✅ passou**, dentro do limite abaixo.
- **Limite:** o CEL-02 simula ausência total de conexão. A perda da resposta após o processamento da retirada passou a ser coberta pelo CEL-03. Ainda não foram realizados testes em aparelho físico ou em condições reais de instabilidade de rede. Por isso H4/H8 permanecem ⚠️.

| Página no celular | Retirada confirmada | Sem conexão | Reenvio após reconectar |
|---|---|---|---|
| ![Página no celular](evidencias/prints/CEL-01-01-pagina-no-celular.png) | ![Retirada confirmada no celular](evidencias/prints/CEL-01-02-retirada-confirmada-no-celular.png) | ![Aviso de sem conexão](evidencias/prints/CEL-02-01-aviso-sem-conexao.png) | ![Retirada confirmada depois de reconectar](evidencias/prints/CEL-02-02-reenvio-apos-reconectar.png) |

### CEL-03 — perda da resposta após confirmação da retirada

- **Objetivo:** validar a integridade dos dados quando o servidor confirma a retirada, mas a resposta não chega ao motorista.
- **Funcionalidades:** H4, H8, H5 e critério 8d.
- **Como:** teste automatizado com Playwright, utilizando o viewport do Pixel 7 e interceptação da resposta HTTP após o processamento da requisição pelo servidor.
- **Ambiente:** aplicação integrada ao PostgreSQL 16, executada via Docker Compose.
- **Data da execução:** 02/12/2026.

| # | Passo | Esperado | Obtido | Status |
|---|---|---|---|:--:|
| 1 | Publicar e aceitar uma doação pela API | Doação com status `aceita` | Igual ao esperado | ✅ |
| 2 | Confirmar a retirada e interromper a entrega da resposta | Servidor retorna HTTP 200, mas a interface apresenta erro de conexão | Igual ao esperado | ✅ |
| 3 | Consultar a doação pela API | Status `retirada`, motorista e horário registrados | Igual ao esperado | ✅ |
| 4 | Reenviar a confirmação da retirada | HTTP 409 — Doação já foi retirada | Igual ao esperado | ✅ |
| 5 | Comparar os dados antes e depois do reenvio | Registro original permanece inalterado | Igual ao esperado | ✅ |
| 6 | Consultar o rastreio pela interface | Status `retirada`, ONG e motorista preservados | Igual ao esperado | ✅ |

**Resultado:** teste aprovado (`1 passed`). A retirada permanece registrada no PostgreSQL, mesmo quando a resposta HTTP não chega ao navegador. O reenvio não modifica os dados originais.

**Limitação:** a mensagem de erro pode confundir o motorista, pois a retirada já foi processada. Recomenda-se avaliar uma melhoria futura na comunicação ao usuário. O cenário utiliza falha simulada e não substitui testes em dispositivo físico ou rede móvel real.

**Evidências:**

| Perda da resposta | Reenvio bloqueado | Rastreabilidade preservada |
|---|---|---|
| ![Perda da resposta](evidencias/prints/CEL-03-01-perda-resposta-apos-retirada.png) | ![Reenvio bloqueado](evidencias/prints/CEL-03-02-reenvio-retirada-ja-confirmada.png) | ![Rastreabilidade preservada](evidencias/prints/CEL-03-03-rastreio-retirada-preservada.png) |

[Execução do teste automatizado CEL-03](evidencias/prints/CEL-03-00-execucao-teste.png).

### Resumo dos cenários

| ID | API (Vitest) | Sistema no ar (curl) | Interface (Playwright) |
|---|:--:|:--:|:--:|
| C1 | ✅ | ✅ | ✅ |
| C2 | ✅ | ✅ | ✅ |
| ERRO-01 | ✅ | ✅ | ✅ |
| ERRO-02 | ✅ | ✅ | ✅ |
| CEL-01 / CEL-02 | — | — | ✅ (offline simulado, ver limite) |
| CEL-03 | — | — | ✅ (perda da resposta HTTP simulada e integridade dos dados validada) |

**Os testes falham quando devem:** removendo a condição `status = 'disponivel'` do `UPDATE` do aceite
(`src/repositorio.js`), o ERRO-01 falhou (1 falhou, 3 passaram). O arquivo foi restaurado depois
(registrado no PR #16).

## Integração contínua

O workflow [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) roda em todo push na `main` e em todo Pull Request:

| Job | O que faz |
|---|---|
| `build-e-testes` | `npm ci`; `npm run test:cobertura` (82 testes, PostgreSQL 16 como *service container*); `npm run db:migrar`; sobe a aplicação e confere `/api/saude`, a página `/` e `/filtro.js`. |
| `e2e` | Depois do primeiro job: `docker compose up -d --build --wait db app`; seed; `npx playwright test` (6 testes); `bash scripts/evidencias-api.sh`; guarda `docker compose ps` e os logs da aplicação; publica tudo como artifact. |

- **Run verde na `main`** (merge do PR #17, os dois jobs): [46877491633](https://github.com/joaofsdev/g1126-prato-cheio/actions/runs/46877491633).
- **Relatório do Playwright e prints do CI:** na página do run, seção **Artifacts**, arquivo
  **`evidencias-e2e`** (relatório HTML, prints, saída do curl e logs; guardado por 30 dias). Para
  abrir o relatório: descompactar e abrir `docs/evidencias/playwright-report/index.html`. A cópia
  gerada localmente está versionada em [`evidencias/playwright-report/`](evidencias/playwright-report/index.html).
- **Lint e build do frontend:** não existem. A interface é um HTML estático com JavaScript puro, sem
  etapa de build. O CI confere que ela é servida e o job `e2e` a testa de verdade.

## Limitações conhecidas

- **Sem autenticação:** o nome da ONG e do motorista é digitado, não verificado. Qualquer pessoa pode
  aceitar ou retirar em nome de outra.
- **Regra 3 não decidida:** uma doação aceita e nunca retirada fica `aceita` para sempre.
- **Conexão instável parcialmente testada:** foram simuladas a ausência total de conexão (CEL-02) e a perda da resposta HTTP após a gravação da retirada (CEL-03). O novo teste comprova que o reenvio retorna HTTP 409 e preserva integralmente os dados originais. Entretanto, a mensagem de erro ainda pode confundir o motorista. Permanecem pendentes os testes em aparelho físico e rede móvel real.
- **A retirada não confere a validade:** uma doação aceita pode ser retirada depois de vencida.
- **Filtro só no navegador:** a H9 filtra a lista já carregada. Não há filtro na API.
- **Lista não se atualiza sozinha:** uma ONG com a página aberta só vê o aceite de outra ao recarregar
  ou ao tentar aceitar (é exatamente o ERRO-01).
- **Revisão de código:** os PRs #14 a #17 e o de documentação foram integrados **sem revisão humana**,
  por causa do prazo da apresentação, só com o CI verde. A revisão posterior foi pedida a @iagokoch
  (ver [`retrospectiva.md`](retrospectiva.md)).
- **Interface redesenhada, mas validada só no Chromium:** o redesign (antes e depois em
  [`redesign-antes.png`](evidencias/prints/redesign-antes.png) e
  [`redesign-depois.png`](evidencias/prints/redesign-depois.png)) passou nos 6 testes do Playwright no
  desktop e no viewport do Pixel 7. Não foi testado em Firefox, Safari, num celular físico nem com leitor
  de tela. O contraste foi calculado (texto branco no verde `#2f6b3f`: 6,4:1; todos os pares de texto acima de 4,5:1), não medido por ferramenta
  de auditoria.

## Mudanças de critério ao longo do semestre

- A **H9** (filtro por tipo) foi implementada no PR #13 sem critérios escritos. Os critérios 9a–9d
  foram escritos depois, a partir do comportamento e dos testes que já existiam, e estão em [`projeto.md`](projeto.md).
- A **H8** previa "pelo celular, com conexão instável". Os critérios 8a–8d só cobrem a regra de
  negócio, e a condição de uso continua sem validação completa (⚠️ acima).

## Uso de IA

Os cenários de integração, os testes e2e, o seed, o job de CI e este documento foram produzidos com o
Claude Code, a partir dos critérios da análise. A verificação foi feita assim:

- toda evidência acima vem de um comando executado de verdade, e os arquivos estão em `docs/evidencias/`;
- os prints foram abertos e conferidos um a um;
- o teste de exclusividade foi quebrado de propósito para confirmar que falha.

O cenário complementar CEL-03 e sua documentação foram desenvolvidos com auxílio do ChatGPT. O teste foi executado localmente com Playwright, utilizando a aplicação integrada ao PostgreSQL via Docker Compose. As quatro evidências geradas foram conferidas individualmente.