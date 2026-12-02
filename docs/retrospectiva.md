# Retrospectiva — Atividade de integração (Unidade 3)

- **Data:** 02/12/2026 (dia da apresentação) · **Grupo:** g1126 — Prato Cheio (Code4Food)
- **PRs desta atividade:** [#14](https://github.com/joaofsdev/g1126-prato-cheio/pull/14) (sistema completo no Docker),
  [#15](https://github.com/joaofsdev/g1126-prato-cheio/pull/15) (filtro em módulo + `data-testid`),
  [#16](https://github.com/joaofsdev/g1126-prato-cheio/pull/16) (cenários de integração),
  [#17](https://github.com/joaofsdev/g1126-prato-cheio/pull/17) (Playwright, seed e job `e2e`) e o PR de documentação.

## Ponto de partida

O reconhecimento mostrou que **as 13 branches de funcionalidade já estavam integradas** na `main`
(PRs #1 a #13, todos com merge commit, todas as branches com 0 commits à frente). Por isso a
integração desta atividade não foi "juntar branches antigas": foi fechar o que faltava para provar que
o sistema funciona **inteiro**:

- a aplicação subindo junto com o banco;
- cenários que cruzam funcionalidades;
- testes pela interface;
- CI de ponta a ponta;
- documentação com evidências.

A suíte começou com **77 testes** e terminou com **82**.

## Dificuldades

### Conflitos

- **Nenhum conflito de merge no git.** Cada PR saiu da `main` atualizada e mexia em arquivos
  diferentes, e os quatro entraram em sequência sem conflito.
- **O "conflito" real era de acoplamento.** O teste da História 9 recortava trechos do **texto** do
  `index.html` e os executava. Qualquer mudança na página, até um `data-testid` para o Playwright,
  quebraria o teste. Resolvemos antes de mexer na tela: a lógica foi para `public/filtro.js`, que a
  página e o teste importam (PR #15).

### Ambiente e banco

- **Porta 5432 ocupada** por um PostgreSQL de outro projeto na máquina. Usamos `DB_PORTA=5434` no
  `.env`, que o `docker-compose.yml` já aceitava.
- **Docker dentro do WSL, sem Docker Desktop.** Por isso não usamos Testcontainers: ele teria que
  falar com o Docker do WSL a partir do Node do Windows. Os testes de integração usam o PostgreSQL do
  compose (`db-teste`) e, no CI, o *service container*, que o enunciado aceita. Também foi preciso
  `MSYS_NO_PATHCONV=1` para chamar o `wsl` pelo Git Bash sem ele converter o caminho `/mnt/c/...`.
- **Node 20 no sistema, projeto exige 22.13** (`engine-strict`). Usamos um Node 22 portátil.
- **Proxy corporativo interceptando TLS.** O download do Chromium do Playwright falhou com
  `SELF_SIGNED_CERT_IN_CHAIN`. Não desligamos a verificação de certificado: usamos
  `NODE_OPTIONS=--use-system-ca`, para o Node confiar no repositório de certificados do Windows.
- **Acentos quebrados no curl.** No Git Bash do Windows, `curl -d '{"tipo":"Pão"}'` gravou `P�o`. O
  servidor estava certo (com o corpo vindo de um arquivo UTF-8, o `ã` chegou como `\xe3`). O script de
  evidências manda o JSON por stdin.
- **CRLF em script shell.** Com `core.autocrlf=true`, um `.sh` clonado no Windows sairia com CRLF e o
  bash falharia. Adicionamos `.gitattributes` com `*.sh text eol=lf` (PR #16).

### CI

- **O primeiro run do PR #17 falhou** ([46876804395](https://github.com/joaofsdev/g1126-prato-cheio/actions/runs/46876804395)).
  O `npm test` (Vitest) passou a encontrar os `e2e/tests/*.spec.ts`, que são do Playwright e não
  carregam sem as dependências de `e2e/`. Os 82 testes da aplicação passaram, mas os 2 arquivos e2e
  falharam. Correção: `include: ['tests/**/*.test.js']` no `vitest.config.js` (commit `e982ac1`). O
  run seguinte ficou verde ([46877105057](https://github.com/joaofsdev/g1126-prato-cheio/actions/runs/46877105057)).
- O token do `gh` não tinha o escopo `workflow`, necessário para alterar arquivos em
  `.github/workflows/`. Isso foi identificado antes de mexer no `ci.yml`.

### Testes e2e

- **Corrida com a lista assíncrona.** O filtro busca a lista de novo a cada tecla. Num teste rápido,
  contar os itens logo depois de digitar deu 2 em vez de 1, porque a contagem foi lida antes do
  redesenho. Nos testes usamos asserções do Playwright que esperam (`toHaveCount`, `toBeVisible`), e
  não leituras diretas.
- **Testar o 409 pela tela pedia duas ONGs ao mesmo tempo.** O ERRO-01 abre duas abas: a segunda
  ainda mostra a doação quando a primeira aceita, como aconteceria de verdade.
- Abrimos os prints um a um para conferir. O campo de data aparece como `mm/dd/yyyy` porque o
  Chromium segue a localidade do sistema, um detalhe sem impacto.

## Decisões e por quê

| Decisão | Por quê |
|---|---|
| **Merge sem revisão humana, com CI verde e revisão posterior** | Ver a seção abaixo. |
| PostgreSQL do compose e do CI em vez de Testcontainers | Docker no WSL sem Docker Desktop. O enunciado aceita o Postgres do CI. |
| Manter o serviço `db` (sem renomear para `postgres`) | Renomear quebraria a documentação e o volume de quem já usava o compose. |
| Credenciais do compose vindas do `.env`, com os valores antigos como padrão | Quem já usava o compose não precisa mudar nada. |
| Seed só insere com a tabela vazia; `--limpar` é explícito | Não apagar sem querer os dados de quem roda `npm run seed`. |
| Prints e relatório versionados em `docs/evidencias/` e também publicados como artifact no CI | A banca vê os prints no GitHub sem baixar nada, e o CI prova que eles são reproduzíveis. |
| **Sem redesign visual nesta atividade** | Só o necessário para a integração (`data-testid`). O redesign fica como próximo passo. |
| H4/H8 como ⚠️ | O Playwright simula **ausência total** de conexão, não conexão instável. |
| Regra 3 e autenticação só documentadas | A Regra 3 depende da Marta. Autenticação está fora do escopo. |

### Decisão: merge sem revisão de outro integrante

- **O que a regra pede:** a nossa Definição de Pronto (README) exige que o PR seja **revisado e
  aprovado por pelo menos outro integrante** antes do merge.
- **O que fizemos:** os PRs #14 a #17 foram abertos com revisão pedida a @iagokoch. Como a apresentação
  é hoje e o revisor não conseguiria aprovar a tempo, a revisão foi **substituída por CI verde +
  revisão posterior**. Antes de cada merge, comentamos no PR o motivo, o link do run verde e o pedido
  de revisão posterior. Depois de cada merge rodamos a suíte de novo na `main`:
  - depois do #14: 77 testes;
  - depois do #15: 78;
  - depois do #16: 82;
  - depois do #17: 82, porque esse PR não acrescentou testes ao Vitest.
- **Risco aceito:** um defeito que o CI não pega pode ter entrado na `main` sem um segundo par de
  olhos. Exemplos: um erro de lógica sem teste, um texto errado na documentação ou uma decisão de
  design discutível. O CI cobre o que está testado, não o que ninguém pensou em testar. A revisão
  posterior pode pedir mudanças, que entrarão em PRs novos.
- **O que faríamos diferente:** abrir os PRs **mais cedo**, um por vez, assim que cada parte ficasse
  pronta, e não todos no dia da entrega, para dar tempo de revisão.

## Aprendizados

- **Integração vai além do merge.** As branches já estavam na `main` e mesmo assim faltava provar
  que o sistema funcionava inteiro. O que deu essa prova foi o mesmo cenário rodando em três níveis:
  API com PostgreSQL, sistema no ar com curl e interface com Playwright.
- **Um teste só vale se falha quando deve.** Quebramos de propósito a exclusividade do aceite e o
  ERRO-01 falhou. Sem isso, um teste verde poderia estar verde por acaso.
- **Testar pela tela exige seletores pensados para isso.** Os `data-testid` e os `<fieldset>` com
  `<legend>` (que viram grupos acessíveis) deixaram os testes legíveis e estáveis.
- **O CI pega o que esquecemos de rodar.** Depois de criar `e2e/`, não rodamos o `npm test` da raiz
  antes do push. O CI rodou e a falha apareceu na hora. Localmente ela se reproduziu igual
  (2 arquivos falhando, 82 testes passando).

## O que faríamos diferente

- Abrir os PRs mais cedo, para ter tempo de revisão humana (ver a decisão acima).
- Escrever os critérios de aceite **antes** de implementar a história. A H9 chegou sem critérios e
  eles foram escritos depois, a partir do código.
- Colocar `.gitattributes` e o `include` do Vitest desde o começo do projeto.
- Validar H4/H8 num celular real, com a rede limitada pelas ferramentas do navegador (perfil "3G lento"
  ou perda de pacotes), em vez de só simular offline.

## Próximos passos

1. **Revisão posterior** dos PRs #14 a #17 e do PR de documentação por @iagokoch.
2. **Redesign da interface.** O visual ainda é o do walking skeleton. Os `data-testid` e os testes e2e
   permitem mudar o visual com segurança: se um fluxo quebrar, o CI avisa.
3. Teste de conexão instável (rede lenta, queda depois de o servidor gravar) para fechar H4/H8.
4. Decisão da Marta sobre a Regra 3. Depois, autenticação das ONGs.

## Uso de IA

Esta atividade foi conduzida com o Claude Code: reconhecimento do repositório, Dockerfile, testes,
seed, workflow e documentação. O grupo definiu as regras do processo:

- PR por etapa;
- nada de força-push;
- merge só com CI verde;
- H4/H8 como parcial;
- sem redesign agora.

Toda evidência citada nos documentos vem de comandos executados de verdade, e os arquivos estão em
`docs/evidencias/`.
