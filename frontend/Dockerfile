FROM node:24-bookworm-slim AS build
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
COPY shared/ /app/shared/
RUN npm run build

FROM nginx:stable-alpine
ENV BACKEND_ORIGIN=http://backend:4000
COPY frontend/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build --chown=nginx:nginx /app/frontend/dist /usr/share/nginx/html
EXPOSE 80
