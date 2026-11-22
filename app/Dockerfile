FROM node:22

WORKDIR /app
COPY . .
RUN npm install --legacy-peer-deps

ENV NODE_ENV=production
EXPOSE 3001

CMD ["npx", "tsx", "src/server/main.ts"]
