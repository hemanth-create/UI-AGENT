# Agentation MCP

MCP (Model Context Protocol) server for Agentation visual feedback.

This local-only fork is designed to keep Agentation transport on the machine running the browser and coding agent. The HTTP server binds to `127.0.0.1`, CORS accepts absent origins or HTTP loopback origins only, cloud proxy behavior is disabled, API keys are rejected, and webhook environment variables are ignored.

## Installation

```bash
npm install agentation-mcp
# or
pnpm add agentation-mcp
```

## Quick Start

### 1. Add to your agent

```bash
npx add-mcp "npx -y agentation-mcp server"
```

Or for Claude Code specifically:

```bash
claude mcp add agentation -- npx agentation-mcp server
```

### 2. Start the server

```bash
agentation-mcp server
```

This starts:

- HTTP server on `http://127.0.0.1:4747` for browser toolbar sync.
- MCP server on stdio for your coding agent.

### 3. Verify your setup

```bash
agentation-mcp doctor
```

`GET /health` and `GET /status` return `mode: "local-only"`.

## CLI Commands

```bash
agentation-mcp init                    # Setup wizard
agentation-mcp server [options]        # Start the annotation server
agentation-mcp doctor                  # Check your setup
agentation-mcp help                    # Show help
```

### Server Options

```bash
--port <port>      # HTTP server port (default: 4747)
--mcp-only         # Skip HTTP server, only run MCP on stdio
--http-url <url>   # Local HTTP loopback URL for MCP to fetch from
--store <mode>     # memory (default) or sqlite
```

Only HTTP loopback URLs are accepted for `--http-url`, such as `http://localhost:4747`, `http://127.0.0.1:4747`, or `http://[::1]:4747`.

`--api-key` and `AGENTATION_API_KEY` are not supported in this fork and do not enable cloud behavior.

## Storage

The default store is in-memory. It does not create `~/.agentation/store.db`.

Opt into SQLite explicitly:

```bash
agentation-mcp server --store sqlite
```

or:

```bash
AGENTATION_STORE=sqlite agentation-mcp server
```

## Disabled Remote Delivery

Webhooks are disabled in this fork. The following environment variables are ignored:

- `AGENTATION_WEBHOOK_URL`
- `AGENTATION_WEBHOOKS`

Browser `webhookUrl` props are compatibility no-ops. Use local MCP tools or local in-process callbacks instead.

## MCP Tools

| Tool | Description |
|------|-------------|
| `agentation_list_sessions` | List all active annotation sessions |
| `agentation_get_session` | Get a session with all its annotations |
| `agentation_get_pending` | Get pending annotations for a session |
| `agentation_get_all_pending` | Get pending annotations across all sessions |
| `agentation_acknowledge` | Mark an annotation as acknowledged |
| `agentation_resolve` | Mark an annotation as resolved |
| `agentation_dismiss` | Dismiss an annotation with a reason |
| `agentation_reply` | Add a reply to an annotation thread |
| `agentation_watch_annotations` | Block until new annotations appear, then return a batch |

## HTTP API

### Sessions

- `POST /sessions` - Create a new session
- `GET /sessions` - List all sessions
- `GET /sessions/:id` - Get session with annotations

### Annotations

- `POST /sessions/:id/annotations` - Add annotation
- `GET /annotations/:id` - Get annotation
- `PATCH /annotations/:id` - Update annotation
- `DELETE /annotations/:id` - Delete annotation
- `GET /sessions/:id/pending` - Get pending annotations
- `GET /pending` - Get all pending annotations

### Events

- `GET /sessions/:id/events` - Session SSE stream
- `GET /events` - Global SSE stream, optionally filtered with `?domain=...`

### Health

- `GET /health` - Health check
- `GET /status` - Server status

## Privacy Boundary

Agentation MCP keeps Agentation transport local. It does not guarantee your coding agent or AI model is local. If your agent uses a remote model, sanitized annotation content can still be sent to that model by the agent.

## Programmatic Usage

```typescript
import { startHttpServer, startMcpServer } from "agentation-mcp";

startHttpServer(4747);
await startMcpServer("http://localhost:4747");
```

## License

PolyForm Shield 1.0.0
