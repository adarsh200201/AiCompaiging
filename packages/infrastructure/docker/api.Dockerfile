FROM node:20-alpine AS builder

WORKDIR /app

# Copy shared package
COPY packages/shared ./packages/shared

# Copy API package files
COPY packages/api/package.json packages/api/tsconfig.json ./packages/api/

# Install dependencies
WORKDIR /app/packages/api
RUN npm ci

# Copy source and build
COPY packages/api/src ./src
RUN npm run build

# Production stage
FROM node:20-alpine AS runner

WORKDIR /app

RUN addgroup -g 1001 nodegroup && adduser -S -u 1001 -G nodegroup nodeuser

COPY --from=builder /app/packages/api/dist ./dist
COPY --from=builder /app/packages/api/package.json ./package.json

RUN npm ci --omit=dev

RUN mkdir -p logs && chown -R nodeuser:nodegroup logs

USER nodeuser

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:3001/health || exit 1

CMD ["node", "dist/server.js"]
