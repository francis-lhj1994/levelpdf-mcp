FROM node:22-alpine

WORKDIR /app

COPY package.json index.mjs LICENSE README.md ./

ENV NODE_ENV=production
ENV LEVELPDF_API_URL=https://levelpdf.com

ENTRYPOINT ["node", "/app/index.mjs"]
