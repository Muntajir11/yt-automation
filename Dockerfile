FROM node:22-bookworm-slim
WORKDIR /app

COPY package.json package-lock.json tsconfig.json tsconfig.build.json ./
RUN npm ci

COPY src ./src
RUN npm run build && npm prune --omit=dev

USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
