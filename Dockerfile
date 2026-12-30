# Daemonless, non-root stdio MCP container for DepCred (`com.depcred/mcp`)
FROM node:22-alpine

LABEL io.modelcontextprotocol.server.name="com.depcred/mcp"
LABEL org.opencontainers.image.title="DepCred MCP Server"
LABEL org.opencontainers.image.description="Keyless de-inflated Python/AI dependency adoption, Star divergence & maintainer survival MCP bridge."
LABEL org.opencontainers.image.url="https://depcred.com"
LABEL org.opencontainers.image.source="https://github.com/depcred/depcred-agent-starter"
LABEL org.opencontainers.image.licenses="MIT"
LABEL org.opencontainers.image.version="1.0.0"

WORKDIR /app
COPY package.json ./package.json
COPY bin/depcred-mcp.mjs ./bin/depcred-mcp.mjs
RUN chmod 0755 /app/bin/depcred-mcp.mjs

USER node
ENTRYPOINT ["node", "/app/bin/depcred-mcp.mjs"]
