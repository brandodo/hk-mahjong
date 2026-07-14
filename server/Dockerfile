FROM node:20-slim AS builder
WORKDIR /app
COPY server/package*.json ./server/
COPY src/engine/ ./src/engine/
COPY src/ai/ ./src/ai/
COPY src/protocol.ts ./src/
WORKDIR /app/server
RUN npm ci
COPY server/src/ ./src/
COPY server/tsconfig.json ./
RUN npx tsc

FROM node:20-slim
WORKDIR /app
COPY --from=builder /app/server/dist/ ./dist/
COPY --from=builder /app/server/node_modules/ ./node_modules/
COPY --from=builder /app/server/package.json ./
EXPOSE 3001
CMD ["node", "dist/server/src/index.js"]
