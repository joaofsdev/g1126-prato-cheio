// História 9 — filtrar doações por tipo de alimento.
//
// Módulo separado do index.html para que a mesma função rode no navegador e nos
// testes (tests/filtro-doacoes.test.js), sem copiar nem recortar código da página.

/**
 * Devolve as doações cujo tipo contém o termo pesquisado: correspondência parcial,
 * sem diferenciar maiúsculas de minúsculas e ignorando espaços nas pontas.
 * Termo vazio devolve todas as doações.
 *
 * @param {Array<{ tipo: string }>} doacoes
 * @param {string} termo
 * @returns {Array<{ tipo: string }>}
 */
export function filtrarPorTipo(doacoes, termo) {
  const filtro = String(termo ?? '').trim().toLocaleLowerCase('pt-BR');

  return doacoes.filter((d) =>
    d.tipo.toLocaleLowerCase('pt-BR').includes(filtro)
  );
}
