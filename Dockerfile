FROM node:24-slim AS database
RUN apt-get update && apt-get install -y --no-install-recommends sqlite3 && rm -rf /var/lib/apt/lists/*
WORKDIR /build
COPY db ./db
COPY data ./data
RUN sh db/build.sh top500.db

FROM node:24-slim AS packages
WORKDIR /app
COPY app/package.json app/package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

FROM node:24-slim
ENV NODE_ENV=production DB_PATH=/app/top500.db PORT=3000
WORKDIR /app
COPY --from=packages /app/node_modules ./node_modules
COPY app/package.json ./
COPY app/src ./src
COPY app/views ./views
COPY app/public ./public
COPY --from=database /build/top500.db ./
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]
