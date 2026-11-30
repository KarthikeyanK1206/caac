# Skeleton for E-6 and the Increment 1 deploy (design §3 deployment; PC §4.3).
# NOT BUILDABLE YET: server/main.ts arrives with E-6's hello-world (plus the volume-marker boot check)
# and WP5; fixtures/ holds only a README until WP7.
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
