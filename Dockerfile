FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build


FROM node:22-alpine

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=80

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server ./server

EXPOSE 80

CMD ["node", "server/catalog-server.mjs"]
