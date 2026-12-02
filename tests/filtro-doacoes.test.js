import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { filtrarPorTipo } from '../public/filtro.js';

describe('História 9 - Filtrar doações por tipo de alimento', () => {
  const doacoes = [
    { id: 1, tipo: 'Arroz' },
    { id: 2, tipo: 'Feijão' },
    { id: 3, tipo: 'Arroz integral' }
  ];

  it('filtra as doações pelo tipo de alimento', () => {
    const resultado = filtrarPorTipo(doacoes, 'arroz');

    expect(resultado.map((d) => d.id)).toEqual([1, 3]);
  });

  it('ignora diferenças entre letras maiúsculas e minúsculas', () => {
    const resultado = filtrarPorTipo(doacoes, 'ARROZ');

    expect(resultado.map((d) => d.id)).toEqual([1, 3]);
  });

  it('retorna todas as doações quando o filtro está vazio', () => {
    const resultado = filtrarPorTipo(doacoes, '');

    expect(resultado).toEqual(doacoes);
  });

  it('retorna uma lista vazia quando não encontra alimentos', () => {
    const resultado = filtrarPorTipo(doacoes, 'banana');

    expect(resultado).toEqual([]);
  });

  it('ignora espaços antes e depois do termo pesquisado', () => {
    const resultado = filtrarPorTipo(doacoes, '  feijão  ');

    expect(resultado.map((d) => d.id)).toEqual([2]);
  });

  it('a página usa o mesmo módulo de filtro que estes testes', () => {
    const caminho = fileURLToPath(new URL('../public/index.html', import.meta.url));
    const html = readFileSync(caminho, 'utf8');

    expect(html).toContain("import { filtrarPorTipo } from './filtro.js';");
    expect(html).toMatch(/filtrarPorTipo\(\s*doacoes,/);
  });
});
