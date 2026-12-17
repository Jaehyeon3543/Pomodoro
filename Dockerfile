FROM node:24.21.0-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
RUN npm ci --ignore-scripts

FROM dependencies AS build
COPY frontend/ ./frontend/
RUN npm run build -w frontend -- --logLevel error

FROM node:24.21.0-bookworm-slim AS production-dependencies
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
RUN npm ci --omit=dev --ignore-scripts --workspace backend
# Both pinned native packages ship prebuilt binaries. Fail the build if incompatible.
RUN node --input-type=module -e 'import Database from "better-sqlite3"; import argon2 from "argon2"; const db=new Database(":memory:"); db.close(); await argon2.hash("build-compatibility-check", {type:argon2.argon2id});'

FROM node:24.21.0-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOST=0.0.0.0 DB_PATH=/app/data/pomodoro.sqlite
COPY --from=production-dependencies /app/node_modules ./node_modules
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
COPY backend/src/ ./backend/src/
COPY --from=build /app/frontend/dist ./frontend/dist
RUN mkdir -p /app/data && chown node:node /app/data
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD node -e 'const s=require("net").connect(3000,"127.0.0.1",()=>{s.end();process.exit(0)});s.on("error",()=>process.exit(1));s.setTimeout(3000,()=>process.exit(1));'
CMD ["node", "backend/src/server.js"]
