# site: Vite builds the app; a small Node server without packages hands it out. Node runs its TypeScript as it is.
FROM node:26.15.0-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:26.15.0-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
COPY server server
COPY shared shared
COPY content content
# personal-hub takes the saved queries out of the image for the public API
COPY operations operations
COPY --from=build /app/dist dist
USER node
EXPOSE 8080
HEALTHCHECK --interval=5s --retries=20 CMD wget -q -O /dev/null http://127.0.0.1:${PORT:-8080}/health || exit 1
CMD ["node", "server/main.ts"]
