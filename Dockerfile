# Increment 1 fixture-mode image (design §3).
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx vite build

FROM node:24-slim
ENV NODE_ENV=production MODE=fixture
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY shared ./shared
COPY server ./server
COPY config ./config
COPY fixtures ./fixtures
VOLUME ["/data"]
EXPOSE 8080
CMD ["node", "server/main.ts"]
