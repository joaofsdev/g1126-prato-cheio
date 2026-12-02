import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { migrar, limparBanco, encerrar } from '../src/db.js';
import { daquiA } from './ajudantes.js';

// Cenários de integração: cada um atravessa várias funcionalidades pela API, contra o
// PostgreSQL real (banco de teste do vitest.config.js; no CI, o service `postgres`).
// Os mesmos cenários são repetidos pela interface em e2e/tests/cenarios-integracao.spec.ts
// e documentados em docs/validacao.md (IDs C1, C2, ERRO-01, ERRO-02).

const app = criarApp();

function publicar(dados) {
  return request(app).post('/api/doacoes').send(dados);
}

function listar() {
  return request(app).get('/api/doacoes');
}

function aceitar(id, ong) {
  return request(app).post(`/api/doacoes/${id}/aceitar`).send({ ong });
}

function retirar(id, motorista) {
  return request(app).post(`/api/doacoes/${id}/retirar`).send({ motorista });
}

function consultar(id) {
  return request(app).get(`/api/doacoes/${id}`);
}

function idsDaLista(res) {
  return res.body.map((d) => d.id);
}

describe('Cenários de integração (PostgreSQL real)', () => {
  beforeEach(async () => {
    await migrar();
    await limparBanco();
  });

  afterAll(async () => {
    await encerrar();
  });

  it('[C1] publicar → listar → aceitar → sai da lista → rastreio mostra a ONG', async () => {
    // H1: o doador publica duas doações.
    const pao = await publicar({ tipo: 'Pão francês', quantidade: '30 unidades', validade: daquiA(2) });
    const sopa = await publicar({ tipo: 'Sopa de legumes', quantidade: '12 porções', validade: daquiA(1) });
    expect(pao.status).toBe(201);
    expect(sopa.status).toBe(201);
    expect(pao.body.status).toBe('disponivel');

    // H2/H6: a ONG vê as duas, a que vence antes primeiro.
    const antes = await listar();
    expect(antes.status).toBe(200);
    expect(idsDaLista(antes)).toEqual([sopa.body.id, pao.body.id]);

    // H0: a ONG aceita o pão.
    const aceite = await aceitar(pao.body.id, 'ONG Esperança');
    expect(aceite.status).toBe(200);
    expect(aceite.body).toMatchObject({ status: 'aceita', ong: 'ONG Esperança' });

    // Regra 2: o pão sai da lista; a sopa continua.
    const depois = await listar();
    expect(idsDaLista(depois)).toEqual([sopa.body.id]);

    // H5: a Vigilância ainda encontra o pão pelo número, com a ONG e os dois instantes.
    const rastreio = await consultar(pao.body.id);
    expect(rastreio.status).toBe(200);
    expect(rastreio.body).toMatchObject({
      tipo: 'Pão francês',
      quantidade: '30 unidades',
      validade: daquiA(2),
      status: 'aceita',
      ong: 'ONG Esperança',
      motorista: null
    });
    expect(new Date(rastreio.body.aceita_em) >= new Date(rastreio.body.criada_em)).toBe(true);
  });

  it('[C2] publicar → aceitar → confirmar retirada → rastreio mostra motorista e horário', async () => {
    const { body: doacao } = await publicar({ tipo: 'Frutas da estação', quantidade: '8 kg', validade: daquiA(3) });

    // H0: aceite pela ONG.
    expect((await aceitar(doacao.id, 'Cozinha Comunitária Vila Nova')).status).toBe(200);

    // H8: o motorista confirma a retirada.
    const retirada = await retirar(doacao.id, 'Maria Souza');
    expect(retirada.status).toBe(200);
    expect(retirada.body).toMatchObject({ status: 'retirada', motorista: 'Maria Souza' });

    // H5: o rastreio guarda a história inteira (ONG, motorista e os três instantes, em ordem).
    const { status, body } = await consultar(doacao.id);
    expect(status).toBe(200);
    expect(body).toMatchObject({
      status: 'retirada',
      ong: 'Cozinha Comunitária Vila Nova',
      motorista: 'Maria Souza'
    });
    const criada = new Date(body.criada_em);
    const aceita = new Date(body.aceita_em);
    const retiradaEm = new Date(body.retirada_em);
    expect(aceita >= criada && retiradaEm >= aceita).toBe(true);

    // H2: doação retirada não volta para a lista de disponíveis.
    expect(idsDaLista(await listar())).not.toContain(doacao.id);
  });

  it('[ERRO-01] segunda ONG tenta aceitar a mesma doação → 409 e o primeiro aceite é mantido', async () => {
    const { body: doacao } = await publicar({ tipo: 'Arroz', quantidade: '20 kg', validade: daquiA(5) });
    expect((await aceitar(doacao.id, 'ONG Esperança')).status).toBe(200);

    const segunda = await aceitar(doacao.id, 'ONG Recomeço');

    expect(segunda.status).toBe(409);
    expect(segunda.body).toEqual({ erro: 'Doação já foi aceita por outra ONG' });
    const { body } = await consultar(doacao.id);
    expect(body.ong).toBe('ONG Esperança');
  });

  it('[ERRO-02] retirada de doação ainda não aceita → 409 e nada muda', async () => {
    const { body: doacao } = await publicar({ tipo: 'Leite', quantidade: '15 litros', validade: daquiA(4) });

    const res = await retirar(doacao.id, 'Maria Souza');

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ erro: 'Somente doações aceitas podem ter a retirada confirmada' });
    const { body } = await consultar(doacao.id);
    expect(body).toMatchObject({ status: 'disponivel', ong: null, motorista: null, retirada_em: null });
    expect(idsDaLista(await listar())).toContain(doacao.id);
  });
});
