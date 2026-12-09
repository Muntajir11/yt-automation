FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY package.json package-lock.json tsconfig.json tsconfig.build.json ./
RUN npm ci

COPY src ./src
COPY .agent ./.agent
COPY .agents ./.agents
RUN npm run build && npm prune --omit=dev

USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
