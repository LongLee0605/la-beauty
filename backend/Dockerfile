FROM node:24-bookworm-slim AS manifests
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./

FROM manifests AS build
RUN npm ci --no-audit --no-fund
COPY backend/admin ./admin
COPY backend/vite.config.js ./
COPY shared/ /app/shared/
RUN npm run build

FROM manifests AS dependencies
RUN npm ci --omit=dev --no-audit --no-fund

FROM node:24-bookworm-slim
ENV NODE_ENV=production DATA_DIR=/app/data PORT=4000
WORKDIR /app/backend
COPY --from=dependencies --chown=node:node /app/backend/node_modules ./node_modules
COPY --from=build --chown=node:node /app/backend/dist-admin ./dist-admin
COPY --chown=node:node shared/ /app/shared/
COPY --chown=node:node backend/package.json ./
COPY --chown=node:node backend/src ./src
COPY --chown=node:node backend/public ./public
RUN mkdir /app/data && chown node:node /app/data
USER node
EXPOSE 4000
CMD ["node", "src/server.js"]
