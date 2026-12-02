export default {
  test: {
    // Só os testes da aplicação. Os testes e2e (e2e/tests/*.spec.ts) são do Playwright,
    // têm dependências próprias e rodam com `npx playwright test` dentro de e2e/.
    include: ['tests/**/*.test.js'],
    // Os testes rodam contra o PostgreSQL de teste (serviço `db-teste` do
    // docker-compose.yml), nunca contra o banco de desenvolvimento.
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ??
        'postgres://pratocheio:pratocheio@localhost:5433/pratocheio_teste'
    },
    // Todos os arquivos de teste usam o mesmo banco e o limpam antes de cada teste:
    // rodar arquivos em paralelo faria um apagar os dados do outro.
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      include: ['src/**', 'public/**/*.js'],
      reporter: ['text', 'html']
    }
  }
};
