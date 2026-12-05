
# Step 01 — Hello World MCP Server

## Project
Build and deploy a stateless MCP server using Cloudflare Workers.

## MCP Server URL
https://learn-mcp-step-01.hadikhan-ai.workers.dev/mcp

## Tools Implemented

### 1. greet
- Accepts a name.
- Returns a personalized greeting.

### 2. get_time
- Accepts an optional IANA timezone.
- Returns the current date and time.
- Defaults to UTC.

## Technologies
- TypeScript
- Cloudflare Workers
- MCP SDK
- Vitest
- Python MCP SDK
- OpenAI Responses API

## Verification
- Production MCP connection tested.
- Both tools successfully executed.
- GPT successfully selected and called both tools.
- Automated tests passed, including 20 concurrent calls.
- TypeScript typecheck passed.
- Claude successfully connected to the production MCP server.
- Claude successfully discovered and executed both `greet` and `get_time`.

## Deployment
https://learn-mcp-step-01.hadikhan-ai.workers.dev
