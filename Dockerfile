FROM node:26-alpine

LABEL org.opencontainers.image.title="LevelPDF EN 16931 E-Invoice & PDF/A-3b MCP Server" \
      org.opencontainers.image.description="Stateless European EN 16931 e-invoice validator, Stripe bridge, and German Leitweg-ID MCP server with zero data retention." \
      org.opencontainers.image.source="https://github.com/francis-lhj1994/levelpdf-mcp" \
      org.opencontainers.image.url="https://levelpdf.com" \
      org.opencontainers.image.licenses="MIT"

WORKDIR /app

COPY --chown=node:node package.json index.mjs LICENSE README.md ./

ENV NODE_ENV=production
ENV LEVELPDF_API_URL=https://levelpdf.com

USER node

ENTRYPOINT ["node", "/app/index.mjs"]
