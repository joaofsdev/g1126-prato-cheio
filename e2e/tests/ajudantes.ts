import path from 'node:path';
import { expect, type Page, type APIRequestContext } from '@playwright/test';

// Os prints ficam versionados junto com a documentação (docs/validacao.md os exibe).
export const PASTA_PRINTS = path.resolve(__dirname, '../../docs/evidencias/prints');

/** Salva um print com nome descritivo, ex.: print(page, 'C1-01-pagina-inicial'). */
export async function print(page: Page, nome: string, fullPage = true) {
  await page.screenshot({ path: path.join(PASTA_PRINTS, `${nome}.png`), fullPage });
}

/** Data AAAA-MM-DD a `dias` dias de hoje, no fuso da operação (igual a tests/ajudantes.js). */
export function daquiA(dias: number): string {
  const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const data = new Date(`${hoje}T00:00:00Z`);
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

/** Sufixo curto para cada execução criar doações com nome único (o banco é compartilhado). */
export function lote(): string {
  return `lote ${Date.now().toString().slice(-5)}`;
}

// --- Partes da tela (cada <fieldset> com <legend> é um "group" acessível) ----------

export const tela = (page: Page) => ({
  publicar: page.getByRole('group', { name: 'Publicar doação' }),
  ong: page.getByLabel('Nome da ONG (usado ao aceitar)'),
  filtro: page.getByLabel('Filtrar por tipo de alimento'),
  lista: page.getByTestId('lista-doacoes'),
  item: (texto: string) => page.getByTestId('doacao').filter({ hasText: texto }),
  erroAceitar: page.getByTestId('erro-aceitar'),
  retirada: page.getByRole('group', { name: 'Confirmar retirada da doação' }),
  rastreio: page.getByRole('group', { name: 'Consultar doação (rastreio)' })
});

/** Preenche o formulário do doador (sem clicar em Publicar). */
export async function preencherPublicacao(page: Page, tipo: string, quantidade: string, dias: number) {
  const form = tela(page).publicar;
  await form.getByLabel('Tipo de alimento').fill(tipo);
  await form.getByLabel('Quantidade').fill(quantidade);
  await form.getByLabel('Validade / retirar até').fill(daquiA(dias));
}

/** Publica pela tela e devolve o número (id) que a doação recebeu na lista. */
export async function publicarPelaTela(page: Page, tipo: string, quantidade: string, dias: number) {
  await preencherPublicacao(page, tipo, quantidade, dias);
  await tela(page).publicar.getByRole('button', { name: 'Publicar' }).click();
  const item = tela(page).item(tipo);
  await expect(item).toBeVisible();
  return Number(await item.getAttribute('data-id'));
}

/** Consulta o rastreio pela tela. */
export async function consultarRastreio(page: Page, id: number) {
  const r = tela(page).rastreio;
  await r.getByLabel('Número da doação').fill(String(id));
  await r.getByRole('button', { name: 'Consultar' }).click();
  await expect(page.getByTestId('rastreio-status')).toBeVisible();
}

/** Pré-condição pela API (mais rápida que pela tela): publica e, se pedido, aceita. */
export async function criarPelaApi(
  request: APIRequestContext,
  dados: { tipo: string; quantidade: string; dias: number; ong?: string }
): Promise<number> {
  const res = await request.post('/api/doacoes', {
    data: { tipo: dados.tipo, quantidade: dados.quantidade, validade: daquiA(dados.dias) }
  });
  expect(res.status()).toBe(201);
  const { id } = await res.json();
  if (dados.ong) {
    const aceite = await request.post(`/api/doacoes/${id}/aceitar`, { data: { ong: dados.ong } });
    expect(aceite.status()).toBe(200);
  }
  return id;
}
