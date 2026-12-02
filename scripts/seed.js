// `npm run seed` — popula o banco de DATABASE_URL com doações de exemplo para a demo
// e para os prints. Dados fictícios: nenhuma ONG, motorista ou doador real.
//
//   npm run seed                  só insere se a tabela estiver vazia
//   npm run seed -- --limpar      APAGA todas as doações e insere as de exemplo
//   docker compose exec app node scripts/seed.js   (mesma coisa, dentro do contêiner)
//
// As datas são relativas a hoje (CURRENT_DATE no fuso de São Paulo), então o seed
// nunca "envelhece". Ele também cria um exemplo de cada status e uma doação vencida,
// que NÃO aparece na lista (Regra 1).
import { criarDb } from '../src/db.js';
import { aplicarMigrations } from '../src/migrar.js';

// [tipo, quantidade, dias até a validade, status, ong, motorista, horas desde a publicação]
const DOACOES = [
  ['Pão francês', '40 unidades', 1, 'disponivel', null, null, 1],
  ['Sopa de legumes', '15 porções', 0, 'disponivel', null, null, 2],
  ['Frutas da estação (banana e maçã)', '12 kg', 3, 'disponivel', null, null, 3],
  ['Arroz integral', '25 kg', 20, 'disponivel', null, null, 5],
  ['Feijão carioca', '18 kg', 30, 'disponivel', null, null, 6],
  ['Iogurte natural', '30 potes', 2, 'aceita', 'ONG Esperança', null, 8],
  ['Marmitas (arroz, feijão e frango)', '20 unidades', 1, 'retirada', 'Cozinha Comunitária Vila Nova', 'Carlos Pereira', 10],
  ['Leite integral', '10 litros', -1, 'disponivel', null, null, 30]
];

const limpar = process.argv.includes('--limpar');
const db = criarDb();

try {
  await aplicarMigrations(db);

  const { rows: [{ total }] } = await db.query('SELECT count(*)::int AS total FROM doacoes');
  if (total > 0 && !limpar) {
    console.log(`O banco já tem ${total} doação(ões); nada foi inserido.`);
    console.log('Para apagar tudo e recriar os exemplos: npm run seed -- --limpar');
  } else {
    await db.transacao(async (query) => {
      if (limpar) await query('TRUNCATE doacoes RESTART IDENTITY');

      for (const [tipo, quantidade, dias, status, ong, motorista, horas] of DOACOES) {
        // Instantes coerentes com o status: publicada há `horas` horas, aceita 30 min
        // depois, retirada 1 h depois do aceite.
        await query(
          `INSERT INTO doacoes (tipo, quantidade, validade, status, ong, motorista,
                                criada_em, aceita_em, retirada_em)
           VALUES ($1, $2, CURRENT_DATE + $3::int, $4, $5, $6,
                   now() - make_interval(hours => $7::int),
                   CASE WHEN $4 IN ('aceita', 'retirada')
                        THEN now() - make_interval(hours => $7::int) + interval '30 minutes' END,
                   CASE WHEN $4 = 'retirada'
                        THEN now() - make_interval(hours => $7::int) + interval '90 minutes' END)`,
          [tipo, quantidade, dias, status, ong, motorista, horas]
        );
      }
    });

    const { rows } = await db.query(
      'SELECT id, tipo, validade, status FROM doacoes ORDER BY id'
    );
    console.log(`Seed aplicado${limpar ? ' (banco limpo antes)' : ''}: ${rows.length} doações.`);
    for (const d of rows) {
      console.log(`  #${d.id}  ${d.status.padEnd(10)}  validade ${d.validade}  ${d.tipo}`);
    }
  }
} catch (erro) {
  console.error('Falha ao aplicar o seed:', erro.cause?.message ?? erro.message);
  process.exitCode = 1;
} finally {
  await db.encerrar();
}
