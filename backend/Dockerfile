# Fictional, read-only hackathon API. Never add DB/AI/Admin secrets as build ARGs.
# The precise Node patch release and npm lock constrain the app build; record the deployed image digest.
FROM node:24.24.0-bookworm-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
COPY prisma/schema.prisma ./prisma/schema.prisma
RUN npm ci --no-audit --no-fund && npm run db:generate
COPY tsconfig.json ./
COPY src/ ./src/
RUN npm run build
# Preserve the generated native Prisma client across pruning dev dependencies.
RUN cp -a node_modules/.prisma/client /tmp/khidmat-prisma-client \
    && npm prune --omit=dev --omit=optional --ignore-scripts --no-audit --no-fund \
    && mkdir -p node_modules/.prisma \
    && rm -rf node_modules/.prisma/client \
    && cp -a /tmp/khidmat-prisma-client node_modules/.prisma/client \
    && node -e "if(typeof require('@prisma/client').PrismaClient !== 'function') process.exit(1)" \
    && test ! -d node_modules/prisma && test ! -d node_modules/tsx && test ! -d node_modules/typescript \
    && rm -rf /tmp/khidmat-prisma-client \
    && rm -f dist/seed.js dist/judge-seed.js dist/finance-seed.js \
    && npm cache clean --force

FROM node:24.24.0-bookworm-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production PORT=10000
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# No bootstrap code, migration scripts, .env, test fixtures, Git or credentials exist in the final layer.
USER node
EXPOSE 10000
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/v1/health',{signal:AbortSignal.timeout(8000)}).then(async r=>{let b=await r.json();if(!r.ok||b.status!=='ok')process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node", "dist/main.js"]
