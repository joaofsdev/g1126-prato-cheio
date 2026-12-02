# Integração contínua — guia rápido para a equipe

Material curto para estudar antes da apresentação. Cada conceito vem com **como ele foi aplicado
aqui**, com links para os PRs e os runs reais.

## O que é CI (integração contínua)

É integrar o código de todos na branch principal **com frequência**, e a cada integração rodar
**automaticamente** o build e os testes. Assim, um defeito aparece minutos depois de entrar, e não
dias depois. Nenhum código vai para a `main` sem passar pelos mesmos testes, no mesmo ambiente limpo.

**Aqui:** o GitHub Actions roda o workflow [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)
em todo push na `main` e em todo Pull Request, com dois jobs:

1. **`build-e-testes`**:
   - instala as dependências;
   - roda os 82 testes contra um **PostgreSQL de verdade** (service container);
   - aplica as migrations;
   - sobe a aplicação e confere a API e a página.
2. **`e2e`**: só roda se o primeiro passar.
   - sobe o sistema inteiro com `docker compose` e aplica o seed;
   - roda os testes do Playwright pela interface e o script com `curl`;
   - publica relatório, prints e logs como **artifact**.

Exemplo de run verde, com os dois jobs: [46877491633](https://github.com/joaofsdev/g1126-prato-cheio/actions/runs/46877491633).

## Pull Request (PR)

É um pedido para juntar uma branch na `main`. No PR a equipe vê o que mudou (diff), discute, revisa e
vê o resultado do CI antes de aceitar. O PR fica como registro de **por que** cada mudança entrou.

**Aqui:** nada entra direto na `main` (ver "Como trabalhar" no README). Cada etapa desta atividade foi
um PR com o template do projeto ("O que faz", "Como verificar", "Uso de IA"):
[#14](https://github.com/joaofsdev/g1126-prato-cheio/pull/14) Docker ·
[#15](https://github.com/joaofsdev/g1126-prato-cheio/pull/15) filtro e seletores ·
[#16](https://github.com/joaofsdev/g1126-prato-cheio/pull/16) cenários de integração ·
[#17](https://github.com/joaofsdev/g1126-prato-cheio/pull/17) Playwright e job e2e.

## Merge

É juntar os commits de uma branch em outra. Usamos **merge commit** (`gh pr merge --merge`), e não
*squash*: o histórico guarda os commits pequenos de cada PR e um commit "Merge pull request #N", que
mostra exatamente quando cada etapa entrou. Nunca usamos `push --force` na `main`.

**Aqui:** `git log --graph` mostra cada PR como um "braço" que volta para a `main`. Por causa do prazo
da apresentação, os PRs #14 a #17 foram integrados com CI verde e **sem revisão humana**; a revisão
posterior foi pedida (ver [`retrospectiva.md`](retrospectiva.md)).

## Conflito de merge

Acontece quando duas branches mudam **as mesmas linhas** do mesmo arquivo e o git não sabe qual
versão manter. A pessoa que integra resolve à mão: entende o que cada lado quis fazer e escreve a
versão final. Depois roda os testes de novo.

**Aqui:** nesta atividade **não houve conflito no git**. Cada PR saiu da `main` atualizada e mexeu em
arquivos diferentes. O problema parecido que apareceu foi de **acoplamento**: o teste da História 9
lia o texto do `index.html`, então qualquer mudança na página o quebraria. A solução (PR #15) foi
tirar a lógica para `public/filtro.js`.

## Teste de integração

Testa **várias partes juntas**, com dependências reais. Aqui, as partes são a rota HTTP, as regras de
negócio, o SQL e o **PostgreSQL de verdade**. Não usa um banco falso. Um cenário de integração bom
**cruza funcionalidades**: o resultado de uma vira a entrada da outra.

**Aqui:** `tests/integracao.test.js` (PR #16):

- **C1:** publicar → listar → aceitar → sai da lista → rastreio;
- **C2:** aceitar → retirar → rastreio;
- **ERRO-01:** segundo aceite → 409;
- **ERRO-02:** retirada sem aceite → 409.

Para provar que o teste não passa por acaso, quebramos de propósito a regra de exclusividade e o
ERRO-01 falhou.

## Teste e2e (ponta a ponta)

Usa o sistema **como o usuário usa**: abre o navegador, clica, digita e confere o que aparece na tela,
com a aplicação e o banco rodando de verdade. É o teste mais próximo da realidade e também o mais
lento, por isso fica com poucos cenários, os mais importantes.

**Aqui:** Playwright em `e2e/`, com dependências separadas da aplicação (PR #17):

- os mesmos C1, C2, ERRO-01 e ERRO-02 pela interface, com um print de cada passo;
- um projeto "celular" (Pixel 7) com a retirada pelo motorista e o aviso quando a conexão cai
  (offline simulado, que **não** é o mesmo que conexão instável).

Os prints estão em [`evidencias/prints/`](evidencias/prints/) e aparecem em [`validacao.md`](validacao.md).

## Como as peças se encaixam

```
branch → commits pequenos → PR → CI (testes + integração + e2e) verde → merge na main → CI de novo na main
```

O primeiro run do PR #17 é um bom exemplo de por que isso importa. O CI **falhou**
([46876804395](https://github.com/joaofsdev/g1126-prato-cheio/actions/runs/46876804395)) porque o
Vitest tentou rodar os arquivos do Playwright. A correção entrou no mesmo PR, o CI ficou verde
([46877105057](https://github.com/joaofsdev/g1126-prato-cheio/actions/runs/46877105057)), e só então
houve o merge.
