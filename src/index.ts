#!/usr/bin/env node

/**
 * PostgreSQL MCP Server
 * Entry point - handles initialization and graceful shutdown
 */

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./server.js";
import { healthCheck, shutdown } from "./db/pool.js";

async function main() {
  try {
    await healthCheck();
    const server = createServer();
    const transport = new StdioServerTransport();
    await server.connect(transport);

    console.error("✓ PostgreSQL MCP Server running on stdio");
  } catch (error) {
    console.error("✗ Fatal error during startup:", error);
    process.exit(1);
  }
}

// Graceful shutdown handlers
process.on("SIGINT", async () => {
  await shutdown();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await shutdown();
  process.exit(0);
});

// Start the server
main().catch((error) => {
  console.error("✗ Unhandled error:", error);
  process.exit(1);
});
