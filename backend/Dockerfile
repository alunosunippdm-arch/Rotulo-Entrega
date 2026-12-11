FROM node:24-bookworm-slim
WORKDIR /app/backend
COPY --chown=node:node backend/ ./
RUN npm install --omit=dev --ignore-scripts --no-audit --no-fund
COPY --chown=node:node src/features/food/data/tbca.json /app/src/features/food/data/tbca.json
COPY --chown=node:node src/features/profile/library.ts /app/src/features/profile/library.ts
COPY --chown=node:node src/features/food/utils/nutrient-display.ts /app/src/features/food/utils/nutrient-display.ts
RUN mkdir -p /data && chown node:node /data
ENV HOST=0.0.0.0 PORT=3001 DATABASE_PATH=/data/rotulo.sqlite
USER node
EXPOSE 3001
CMD ["node", "server.mjs"]
