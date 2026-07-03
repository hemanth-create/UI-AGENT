#!/usr/bin/env node
/**
 * Agentation Server
 *
 * Runs both:
 * - HTTP server for the React component to POST annotations
 * - MCP server for Claude Code to read and act on annotations
 *
 * Usage:
 *   npx agentation-mcp server [--port 4747] [--mcp-only] [--http-url URL] [--store memory|sqlite]
 *   agentation-mcp server [--port 4747] [--mcp-only] [--http-url URL] [--store memory|sqlite]
 *
 * Options:
 *   --port <number>   HTTP server port (default: 4747)
 *   --mcp-only        Skip HTTP server, only run MCP on stdio (for Claude Code MCP config)
 *   --http-url <url>  Local HTTP loopback URL for MCP to fetch from (default: http://localhost:4747)
 *   --store <mode>    Storage backend: memory (default) or sqlite
 */

import { startHttpServer } from "./http.js";
import { startMcpServer } from "./mcp.js";

// Re-export for programmatic use
export { startHttpServer, setCloudApiKey } from "./http.js";
export { startMcpServer, setApiKey } from "./mcp.js";
export * from "./store.js";

// -----------------------------------------------------------------------------
// CLI Argument Parsing
// -----------------------------------------------------------------------------

function parseArgs(): { port: number; mcpOnly: boolean; httpUrl: string; storeMode: "memory" | "sqlite" } {
  const args = process.argv.slice(2);
  let port = 4747;
  let mcpOnly = false;
  let httpUrl = "http://localhost:4747";
  let storeMode: "memory" | "sqlite" =
    process.env.AGENTATION_STORE === "sqlite" ? "sqlite" : "memory";

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--port" && args[i + 1]) {
      const parsed = parseInt(args[i + 1], 10);
      if (!isNaN(parsed) && parsed > 0 && parsed < 65536) {
        port = parsed;
        // Also update httpUrl if port changes and httpUrl wasn't explicitly set
        if (!args.includes("--http-url")) {
          httpUrl = `http://localhost:${port}`;
        }
      }
      i++;
    }
    if (args[i] === "--mcp-only") {
      mcpOnly = true;
    }
    if (args[i] === "--http-url" && args[i + 1]) {
      httpUrl = args[i + 1];
      i++;
    }
    if (args[i] === "--store" && args[i + 1]) {
      const requestedStore = args[i + 1];
      if (requestedStore !== "memory" && requestedStore !== "sqlite") {
        throw new Error("Invalid --store value. Use 'memory' or 'sqlite'.");
      }
      storeMode = requestedStore;
      i++;
    }
    if (args[i] === "--api-key") {
      throw new Error("Agentation local-only mode does not support --api-key or cloud storage.");
    }
  }

  return { port, mcpOnly, httpUrl, storeMode };
}

// -----------------------------------------------------------------------------
// Main
// -----------------------------------------------------------------------------

async function main(): Promise<void> {
  if (process.env.AGENTATION_API_KEY) {
    throw new Error("Agentation local-only mode ignores AGENTATION_API_KEY; unset it before starting the server.");
  }

  const { port, mcpOnly, httpUrl, storeMode } = parseArgs();
  process.env.AGENTATION_STORE = storeMode;

  // Start HTTP server (for browser clients) - skip if --mcp-only
  if (!mcpOnly) {
    startHttpServer(port);
  }

  // Start MCP server (for Claude Code via stdio)
  // MCP fetches from HTTP server (single source of truth)
  await startMcpServer(httpUrl);
}

