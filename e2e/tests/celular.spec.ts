import { test, expect } from '@playwright/test';
import { print, lote, tela, criarPelaApi, consultarRastreio } from './ajudantes';

// Evidência PARCIAL de H4/H8 (motorista confirma a retirada pelo celular).
// Roda no projeto "celular" (viewport e user agent do Pixel 7).
// Limite: o Playwright simula AUSÊNCIA TOTAL de conexão (offline), não conexão
// instável (lenta, com perdas). Por isso H4/H8 ficam como "atende parcialmente".

test('[CEL-01] motorista confirma a retirada pelo celular', async ({ page, request }) => {
  const tipo = `Marmitas (${lote()})`;
  // Pré-condição pela API: doação publicada e aceita por uma ONG.
  const id = await criarPelaApi(request, { tipo, quantidade: '25 unidades', dias: 1, ong: 'ONG Esperança' });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Prato Cheio' })).toBeVisible();
  await print(page, 'CEL-01-01-pagina-no-celular', false);

  const r = tela(page).retirada;
  await r.getByLabel('Número da doação').fill(String(id));
  await r.getByLabel('Nome do motorista voluntário').fill('Carlos Pereira');
  await r.getByRole('button', { name: 'Confirmar retirada' }).click();
  await expect(page.getByTestId('sucesso-retirada'))
    .toHaveText(`Retirada da doação #${id} confirmada com sucesso.`);
  await page.getByTestId('sucesso-retirada').scrollIntoViewIfNeeded();
  await print(page, 'CEL-01-02-retirada-confirmada-no-celular', false);

  await consultarRastreio(page, id);
  await expect(page.getByTestId('rastreio-status')).toHaveText('retirada');
  await expect(page.getByTestId('rastreio-motorista')).toHaveText('Carlos Pereira');
});

test('[CEL-02] sem conexão: a tela avisa, nada é gravado e o reenvio funciona', async ({ page, context, request }) => {
  const tipo = `Sopa (${lote()})`;
  const id = await criarPelaApi(request, { tipo, quantidade: '10 porções', dias: 1, ong: 'ONG Esperança' });

  await page.goto('/');
  const r = tela(page).retirada;
  await r.getByLabel('Número da doação').fill(String(id));
  await r.getByLabel('Nome do motorista voluntário').fill('Carlos Pereira');

  // O celular perde a conexão antes de confirmar.
  await context.setOffline(true);
  await r.getByRole('button', { name: 'Confirmar retirada' }).click();
  await expect(page.getByTestId('erro-retirada')).toHaveText('Sem conexão com o servidor. Tente de novo.');
  await expect(page.getByTestId('sucesso-retirada')).toBeEmpty();
  await page.getByTestId('erro-retirada').scrollIntoViewIfNeeded();
  await print(page, 'CEL-02-01-aviso-sem-conexao', false);

  // Nada foi gravado: a doação continua "aceita".
  await context.setOffline(false);
  const antes = await (await request.get(`/api/doacoes/${id}`)).json();
  expect(antes.status).toBe('aceita');
  expect(antes.motorista).toBeNull();

  // Com a conexão de volta, o mesmo formulário (ainda preenchido) confirma a retirada.
  await expect(r.getByLabel('Nome do motorista voluntário')).toHaveValue('Carlos Pereira');
  await r.getByRole('button', { name: 'Confirmar retirada' }).click();
  await expect(page.getByTestId('sucesso-retirada'))
    .toHaveText(`Retirada da doação #${id} confirmada com sucesso.`);
  await expect(page.getByTestId('erro-retirada')).toBeEmpty();
  await page.getByTestId('sucesso-retirada').scrollIntoViewIfNeeded();
  await print(page, 'CEL-02-02-reenvio-apos-reconectar', false);
});
