# Roteiro da demo — Prato Cheio (3 minutos)

*Trabalho 3 · outra pessoa precisa conseguir reproduzir só lendo isto*

Quem fala em cada bloco é **sugestão**; troquem à vontade, mas cada pessoa precisa ensaiar o seu
bloco pelo menos uma vez. A demo usa os dados do **seed** (`scripts/seed.js`), então os números das
doações são sempre os mesmos: as do seed vão de **#1 a #8** e a primeira publicada ao vivo vira a **#9**.

## Checklist de preparação (10 minutos antes)

- [ ] **Docker no ar:** `docker compose up -d --build`, depois `docker compose ps`. `db` e `app` precisam
      aparecer como `(healthy)`.
- [ ] **Banco populado do zero:** `docker compose exec app node scripts/seed.js --limpar` (ou
      `npm run seed -- --limpar`). A saída deve listar 8 doações, de #1 a #8. **Atenção: `--limpar` apaga
      tudo, inclusive o que foi criado nos ensaios.** Rodem de novo depois do último ensaio.
- [ ] **Conferir a lista:** http://localhost:3000 mostra 5 doações (Sopa, Pão francês, Frutas, Arroz e
      Feijão). Leite (vencida), Iogurte (aceita) e Marmitas (retirada) **não** aparecem.
- [ ] **Onde fica cada coisa na tela** (desktop): à **esquerda**, de cima para baixo, "1 · Doador"
      (publicar), "3 · Motorista" (confirmar retirada) e "4 · Vigilância Sanitária" (consultar). À
      **direita**, "2 · ONG": o campo **Nome da ONG** e o **filtro** ficam juntos no topo da lista. No
      celular tudo empilha na ordem 1 → 2 → 3 → 4.
- [ ] **Abas abertas, nesta ordem:**
  1. **Aba A:** http://localhost:3000 (doador, ONG Esperança e motorista);
  2. **Aba B:** http://localhost:3000 (a "outra ONG" do caso de erro). **Carreguem antes da demo e não
     recarreguem**: ela precisa continuar mostrando a doação #1;
  3. **CI:** a página do último run verde da `main` em
     https://github.com/joaofsdev/g1126-prato-cheio/actions, com os dois jobs `build-e-testes` e `e2e`
     verdes e a seção **Artifacts** visível;
  4. **Relatório do Playwright:** `cd e2e && npm run relatorio` (abre
     `docs/evidencias/playwright-report/`);
  5. **Validação:** `docs/validacao.md` no GitHub (tabela de critérios e limitações).
- [ ] **Plano B aberto numa aba à parte:** a pasta `docs/evidencias/prints/` no GitHub (ver tabela no final).
- [ ] Zoom do navegador em 125% para o público ler. Notificações do sistema desligadas.

## Roteiro cronometrado

| Tempo | Quem fala | O que mostra | Fala sugerida |
|---|---|---|---|
| **0:00–0:20** | William | Aba A, só a página carregada | "Todo dia restaurante e mercado jogam fora comida boa porque não têm um jeito rápido de avisar uma ONG antes de vencer. O Prato Cheio conecta quem tem o excedente a quem consegue buscar, e garante que cada doação vai para uma ONG só." |
| **0:20–1:10** | Caio | **Aba A, cenário C1.** (1) Publicar: tipo "Bolo de cenoura", quantidade "3 bolos", validade amanhã → **Publicar**. A doação #9 aparece na lista. (2) Na coluna da direita, no filtro, digitar "BOLO": só o bolo fica. Apagar o filtro. (3) Ao lado do filtro, em "Nome da ONG", digitar "ONG Esperança" e clicar em **Aceitar** na #9: ela some da lista. (4) À esquerda, embaixo, em "Consultar doação", digitar 9 → **Consultar**: status `aceita`, ONG e horário do aceite. | "O doador publica com só três dados, o mínimo que a Vigilância Sanitária pede. A ONG filtra pelo que a cozinha dela usa. Quando aceita, a doação sai da lista para ninguém mais ir buscar. A Vigilância ainda acha a doação pelo número, com quem aceitou e quando. A doação de leite do nosso banco venceu ontem e por isso nem aparece." |
| **1:10–1:50** | Iago | **Aba A, cenário C2.** À esquerda, em "Confirmar retirada", número 9, motorista "Maria Souza" → **Confirmar retirada**. Aparece, com o ícone de confirmação, "Retirada da doação #9 confirmada com sucesso." Consultar 9 de novo: status `retirada`, motorista e horário. | "Na ponta, o motorista voluntário confirma a coleta pelo celular. O sistema grava quem buscou e a hora. O rastreio agora tem o caminho inteiro: publicada, aceita e retirada, cada passo com horário." |
| **1:50–2:20** | Patrick | **Caso de erro (ERRO-01).** Aba A: ONG "ONG Esperança", **Aceitar** na #1 (Pão francês). Trocar para a **Aba B** (que ainda mostra a #1): ONG "ONG Recomeço", **Aceitar** na #1. Aparece acima da lista, com ícone de erro e em vermelho, **"Doação já foi aceita por outra ONG"** e a #1 some da lista da aba B. | "E se duas ONGs clicam na mesma doação? A segunda recebe uma recusa clara, um HTTP 409, e o pão continua reservado para a primeira. Essa é a regra mais importante do negócio. No banco ela é um UPDATE atômico, então funciona mesmo com os dois pedidos ao mesmo tempo, e temos teste para isso." |
| **2:20–2:45** | João | Aba do **CI** (os dois jobs verdes), depois o **relatório do Playwright** (6 testes verdes; abrir o C1 para mostrar os prints dos passos). | "Tudo isso roda sozinho a cada Pull Request. O primeiro job executa 82 testes contra um PostgreSQL de verdade, incluindo os cenários que vocês viram. O segundo sobe o sistema inteiro com Docker e repete os mesmos cenários pela tela com o Playwright, tirando um print de cada passo. O relatório fica anexado ao run." |
| **2:45–3:00** | Pedro | `docs/validacao.md`, seção "Limitações conhecidas" | "O que ainda não fazemos: não há login, então qualquer um aceita em nome de uma ONG. O que acontece se a ONG aceita e não busca ainda depende de decisão da coordenação. E testamos o celular sem internet, mas não uma conexão instável de verdade. Esses são os próximos passos." |

## Plano B (se algo falhar ao vivo)

Não percam tempo consertando na frente da banca. Digam "vou mostrar o print do teste automatizado
que roda isso" e abram o print correspondente em `docs/evidencias/prints/`:

| Bloco | Se falhar… | Mostrar |
|---|---|---|
| 0:20 C1 (publicar e filtrar) | página não carrega, Docker caiu | `C1-01-lista-inicial.png`, `C1-03-doacao-publicada-na-lista.png`, `C1-04-filtro-por-tipo.png` |
| 0:20 C1 (aceitar e rastreio) | aceite não some, rastreio não abre | `C1-05-aceita-saiu-da-lista.png`, `C1-06-rastreio-aceita.png` |
| 1:10 C2 (retirada) | erro na retirada | `C2-02-retirada-confirmada.png`, `C2-03-rastreio-retirada.png` |
| 1:50 ERRO-01 | a aba B foi recarregada e a #1 sumiu | `ERRO-01-01-segunda-ong-ainda-ve-a-doacao.png`, `ERRO-01-02-mensagem-ja-aceita.png`; alternativa ao vivo: **ERRO-02**, confirmar a retirada da #3 (Frutas, ainda não aceita) → "Somente doações aceitas podem ter a retirada confirmada" (`ERRO-02-01-mensagem-retirada-sem-aceite.png`) |
| 2:20 CI | GitHub lento ou fora | `docs/evidencias/playwright-20261202-094154.txt` e `testes-vitest-20261202-094143.txt` (saídas reais), e o relatório local `docs/evidencias/playwright-report/index.html` |
| pergunta sobre celular | — | `CEL-02-01-aviso-sem-conexao.png`, `CEL-02-02-reenvio-apos-reconectar.png` |

## Passo a passo reproduzível (sem a banca)

```bash
cp .env.example .env
docker compose up -d --build
docker compose exec app node scripts/seed.js --limpar
# abrir http://localhost:3000 e seguir a coluna "O que mostra" acima
```

Para repetir tudo automaticamente, com prints: `cd e2e && npx playwright test`. Isso cria doações
novas no banco, então rodem o seed com `--limpar` de novo antes da apresentação.

## Testado por

Outro integrante executou este roteiro sem ajuda: **[nome]**, em **[data]**.
Se ele travou em algum passo, o roteiro está incompleto: corrijam antes de entregar.
