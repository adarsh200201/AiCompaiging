FROM node:20-alpine AS builder

WORKDIR /app

COPY packages/shared ./packages/shared
COPY packages/web/package.json packages/web/tsconfig.json packages/web/vite.config.ts ./packages/web/

WORKDIR /app/packages/web
RUN npm ci

COPY packages/web/src ./src
COPY packages/web/public ./public
COPY packages/web/index.html ./

RUN npm run build

# Production: serve with nginx
FROM nginx:alpine AS runner

COPY --from=builder /app/packages/web/dist /usr/share/nginx/html
COPY packages/infrastructure/docker/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
