# Production image of the Angular SSR server. Configuration arrives at run time; nothing secret
# is needed to build it. See docs/release/DEPLOYMENT_GUIDE.md.
FROM node:24-alpine AS build
WORKDIR /app
ENV NG_CLI_ANALYTICS=false
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
# The server bundle is self contained: no node_modules at run time.
COPY --from=build /app/dist/clinica-racing-team ./
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/healthz').then((r)=>process.exit(r.ok?0:1),()=>process.exit(1))"
# `node` directly, so SIGTERM reaches the server.
CMD ["node", "server/server.mjs"]
