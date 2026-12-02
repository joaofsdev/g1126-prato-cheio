import { test, expect } from '@playwright/test';
import {
  print, lote, daquiA, tela, preencherPublicacao, publicarPelaTela, consultarRastreio
} from './ajudantes';

// Os mesmos cenários de tests/integracao.test.js (API), agora PELA INTERFACE.
// IDs, passos e prints estão documentados em docs/validacao.md.

test('[C1] publicar → listar → filtrar → aceitar → sai da lista → rastreio mostra a ONG', async ({ page }) => {
  const t = tela(page);
  const tipo = `Bolo de cenoura (${lote()})`;

  // Passo 1: a página carrega a lista de disponíveis (dados do seed).
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Prato Cheio' })).toBeVisible();
  await expect(t.lista.getByTestId('doacao').first()).toBeVisible();
  // H6/Regra 1: nenhuma doação listada tem validade anterior a hoje.
  for (const texto of await t.lista.getByTestId('doacao').allTextContents()) {
    const validade = texto.match(/até (\d{4}-\d{2}-\d{2})/)?.[1];
    expect(validade! >= daquiA(0), `vencida na lista: ${texto}`).toBe(true);
  }
  await print(page, 'C1-01-lista-inicial');

  // Passo 2: o doador preenche e publica (H1).
  await preencherPublicacao(page, tipo, '3 bolos inteiros', 2);
  await print(page, 'C1-02-cadastro-preenchido');
  await t.publicar.getByRole('button', { name: 'Publicar' }).click();
  const item = t.item(tipo);
  await expect(item).toBeVisible();
  await expect(item).toContainText(`3 bolos inteiros (até ${daquiA(2)})`);
  await expect(t.publicar.getByLabel('Tipo de alimento')).toHaveValue('');
  const id = Number(await item.getAttribute('data-id'));
  await print(page, 'C1-03-doacao-publicada-na-lista');

  // Passo 3: a ONG filtra pelo tipo (H9) — parcial e sem diferenciar maiúsculas.
  await t.filtro.fill('BOLO DE CENOURA');
  await expect(t.lista.getByTestId('doacao').filter({ hasNotText: 'Bolo de cenoura' })).toHaveCount(0);
  await expect(item).toBeVisible();
  await print(page, 'C1-04-filtro-por-tipo');
  // H9 (9c): termo sem resultado mostra a mensagem, e não uma lista em branco.
  await t.filtro.fill('jaca em calda');
  await expect(page.getByTestId('lista-vazia')).toHaveText('Nenhuma doação encontrada.');
  await t.filtro.fill('bolo de cenoura');
  await expect(item).toBeVisible();

  // Passo 4: a ONG informa o nome e aceita (H0); a doação sai da lista (Regra 2).
  await t.ong.fill('ONG Esperança');
  await item.getByTestId('aceitar').click();
  await expect(item).toHaveCount(0);
  await expect(t.erroAceitar).toBeEmpty();
  await t.filtro.fill('');
  await expect(t.lista.getByTestId('doacao').first()).toBeVisible();
  await expect(item).toHaveCount(0);
  await print(page, 'C1-05-aceita-saiu-da-lista');

  // Passo 5: a Vigilância consulta o rastreio pelo número (H5).
  await consultarRastreio(page, id);
  await expect(page.getByTestId('rastreio-tipo')).toHaveText(tipo);
  await expect(page.getByTestId('rastreio-status')).toHaveText('aceita');
  await expect(page.getByTestId('rastreio-ong')).toHaveText('ONG Esperança');
  await expect(page.getByTestId('rastreio-aceita-em')).not.toHaveText('—');
  await expect(page.getByTestId('rastreio-motorista')).toHaveText('—');
  await t.rastreio.scrollIntoViewIfNeeded();
  await print(page, 'C1-06-rastreio-aceita');
});

test('[C2] publicar → aceitar → confirmar retirada → rastreio mostra motorista e horário', async ({ page }) => {
  const t = tela(page);
  const tipo = `Pão de queijo (${lote()})`;

  await page.goto('/');
  const id = await publicarPelaTela(page, tipo, '60 unidades', 1);

  // H0: a ONG aceita.
  await t.ong.fill('Cozinha Comunitária Vila Nova');
  await t.item(tipo).getByTestId('aceitar').click();
  await expect(t.item(tipo)).toHaveCount(0);

  // H8: o motorista informa o número e o nome e confirma a retirada.
  await t.retirada.getByLabel('Número da doação').fill(String(id));
  await t.retirada.getByLabel('Nome do motorista voluntário').fill('Maria Souza');
  await print(page, 'C2-01-retirada-preenchida');
  await t.retirada.getByRole('button', { name: 'Confirmar retirada' }).click();
  await expect(page.getByTestId('sucesso-retirada'))
    .toHaveText(`Retirada da doação #${id} confirmada com sucesso.`);
  await expect(page.getByTestId('erro-retirada')).toBeEmpty();
  await print(page, 'C2-02-retirada-confirmada');

  // H5: o rastreio guarda ONG, motorista e o horário da coleta.
  await consultarRastreio(page, id);
  await expect(page.getByTestId('rastreio-status')).toHaveText('retirada');
  await expect(page.getByTestId('rastreio-ong')).toHaveText('Cozinha Comunitária Vila Nova');
  await expect(page.getByTestId('rastreio-motorista')).toHaveText('Maria Souza');
  await expect(page.getByTestId('rastreio-retirada-em')).not.toHaveText('—');
  await print(page, 'C2-03-rastreio-retirada');
});

test('[ERRO-01] segunda ONG tenta aceitar a mesma doação → mensagem 409 na tela', async ({ page, context }) => {
  const tipo = `Arroz (${lote()})`;

  // Duas ONGs com a página aberta ao mesmo tempo (duas abas).
  await page.goto('/');
  await publicarPelaTela(page, tipo, '20 kg', 5);
  const outraOng = await context.newPage();
  await outraOng.goto('/');
  await expect(tela(outraOng).item(tipo)).toBeVisible();

  // A primeira ONG aceita.
  await tela(page).ong.fill('ONG Esperança');
  await tela(page).item(tipo).getByTestId('aceitar').click();
  await expect(tela(page).item(tipo)).toHaveCount(0);

  // A segunda ONG ainda vê a doação (a tela dela não recarregou) e tenta aceitar.
  const t2 = tela(outraOng);
  await t2.ong.fill('ONG Recomeço');
  await print(outraOng, 'ERRO-01-01-segunda-ong-ainda-ve-a-doacao');
  await t2.item(tipo).getByTestId('aceitar').click();

  // A API recusa com 409 e a mensagem aparece; a lista é atualizada.
  await expect(t2.erroAceitar).toHaveText('Doação já foi aceita por outra ONG');
  await expect(t2.item(tipo)).toHaveCount(0);
  await print(outraOng, 'ERRO-01-02-mensagem-ja-aceita');
});

test('[ERRO-02] retirada de doação ainda não aceita → mensagem 409 na tela', async ({ page }) => {
  const t = tela(page);
  const tipo = `Leite (${lote()})`;

  await page.goto('/');
  const id = await publicarPelaTela(page, tipo, '15 litros', 4);

  await t.retirada.getByLabel('Número da doação').fill(String(id));
  await t.retirada.getByLabel('Nome do motorista voluntário').fill('Maria Souza');
  await t.retirada.getByRole('button', { name: 'Confirmar retirada' }).click();

  await expect(page.getByTestId('erro-retirada'))
    .toHaveText('Somente doações aceitas podem ter a retirada confirmada');
  await expect(page.getByTestId('sucesso-retirada')).toBeEmpty();
  // Nada mudou: a doação continua disponível na lista.
  await expect(t.item(tipo)).toBeVisible();
  await print(page, 'ERRO-02-01-mensagem-retirada-sem-aceite');
});
