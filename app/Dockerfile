# INTERVIEWER-ANNOTATION-START
# [CL-04 · T1 · delivery] Image copies the whole context, runs as root, installs everything with --legacy-peer-deps, and runs TypeScript through a dev tool in production; the base is not pinned to a digest and there is no healthcheck.
#     Look near: CMD ["npx", "tsx", "src/server/main.ts"]
# [DSO-08 · T2 · delivery] Dependency hygiene: --legacy-peer-deps hides conflicts, no lockfile enforcement (npm ci), no audit or update automation, an unpinned redis:latest in compose, and a markdown renderer with no sanitiser.
#     Look near: RUN npm install --legacy-peer-deps
# INTERVIEWER-ANNOTATION-END
FROM node:22

WORKDIR /app
COPY . .
RUN npm install --legacy-peer-deps

ENV NODE_ENV=production
EXPOSE 3001

CMD ["npx", "tsx", "src/server/main.ts"]
