FROM node:18-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./
COPY packages/types/package.json ./packages/types/
COPY packages/service/package.json ./packages/service/

RUN npm install

COPY . .

RUN npm run build -w @project/types
RUN npm run build -w @project/service

FROM node:18-alpine

WORKDIR /usr/src/app

COPY --from=builder /usr/src/app/node_modules ./node_modules

COPY --from=builder /usr/src/app/packages/types/dist ./packages/types/dist
COPY --from=builder /usr/src/app/packages/types/package.json ./packages/types/package.json
COPY --from=builder /usr/src/app/packages/service/dist ./packages/service/dist
COPY --from=builder /usr/src/app/packages/service/package.json ./packages/service/package.json

COPY --from=builder /usr/src/app/packages/service/migrations ./packages/service/migrations
COPY --from=builder /usr/src/app/packages/service/.env ./packages/service/.env

WORKDIR /usr/src/app/packages/service

CMD ["sh", "-c", "npx node-pg-migrate up && node dist/index.js"]