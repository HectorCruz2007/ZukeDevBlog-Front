# syntax=docker/dockerfile:1
# Imagen del front en dos etapas: Node solo existe para compilar; la imagen final es Caddy con los archivos estáticos.

# ---------- Etapa 1: builder ----------
FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---------- Etapa 2: runtime (cero Node.js) ----------
FROM caddy:2-alpine
LABEL org.opencontainers.image.source="https://github.com/HectorCruz2007/ZukeDevBlog-Front"
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=builder /app/dist /srv
