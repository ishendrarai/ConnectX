# ─────────────────────────────────────────────────────────────────────────────
# ConnectX Backend — Multi-stage Dockerfile
# Stage 1: builder  — TypeScript compile
# Stage 2: runner   — minimal production image (non-root user)
# ─────────────────────────────────────────────────────────────────────────────

# ── Stage 1: Builder ──────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Install ALL deps (including devDeps for tsc)
COPY package*.json ./
RUN npm ci --include=dev

# Copy source and compile
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ── Stage 2: Production runner ────────────────────────────────────────────────
FROM node:20-alpine AS runner

# Use a dedicated non-root user for security
RUN addgroup -S connectx && adduser -S connectx -G connectx

WORKDIR /app

# Install production deps only
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy compiled output from builder
COPY --from=builder /app/dist ./dist

# Set ownership
RUN chown -R connectx:connectx /app
USER connectx

# Default env (overridden by docker run / compose)
ENV NODE_ENV=production
ENV PORT=5000

EXPOSE 5000

# Tini handles PID 1 signal forwarding and zombie reaping
# (node:20-alpine includes tini via docker-init, or install manually)
CMD ["node", "dist/server.js"]
