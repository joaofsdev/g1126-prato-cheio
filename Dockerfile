# Imagem da aplicação Prato Cheio (API + interface em public/).
# Usada pelo serviço `app` do docker-compose.yml. As migrations são aplicadas
# pelo próprio servidor ao subir (src/server.js).
FROM node:22-alpine

WORKDIR /app

# Só as dependências de produção (express e pg). Copiar o package*.json antes do
# código aproveita o cache do Docker quando só o código muda.
COPY package.json package-lock.json .npmrc ./
RUN npm ci --omit=dev && npm cache clean --force

COPY src ./src
COPY public ./public
COPY migrations ./migrations
COPY scripts ./scripts

ENV NODE_ENV=production \
    PORT=3000

# Não roda como root dentro do contêiner.
USER node

EXPOSE 3000

# `node` direto (sem `npm start`) para o processo receber o SIGTERM do
# `docker compose down` e fechar o servidor e o pool do banco (src/server.js).
CMD ["node", "src/server.js"]
