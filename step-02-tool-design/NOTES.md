# Step 02 — MCP Tool Design

## Deployment

- **Worker:** `learn-mcp-step-02`
- **Live URL:** https://learn-mcp-step-02.hadikhan-ai.workers.dev
- **MCP Endpoint:** https://learn-mcp-step-02.hadikhan-ai.workers.dev/mcp
- **Platform:** Cloudflare Workers
- **Storage:** Cloudflare Workers KV
- **Status:** Successfully deployed

## Overview

Built a remote Model Context Protocol (MCP) server that provides persistent note management through four tools.

The server uses Cloudflare Workers for serverless execution and Cloudflare KV for persistent storage.

## Technologies

- TypeScript
- Model Context Protocol (MCP) SDK
- Cloudflare Workers
- Cloudflare Workers KV
- Zod
- Vitest
- Python MCP SDK
- OpenAI Responses API

## MCP Tools

### 1. `create_note`

Creates and permanently saves a note.

**Input:**
- `title`: Note title
- `content`: Note content

**Output:**
- Unique note ID
- Title
- Content
- Creation timestamp

### 2. `list_notes`

Retrieves all saved notes.

**Output:**
- Array of saved notes
- Total number of notes

Supports KV pagination to retrieve notes across multiple pages.

### 3. `get_note`

Retrieves a specific note using its unique ID.

**Input:**
- `id`: Unique UUID of the note

**Output:**
- Note ID
- Title
- Content
- Creation timestamp

Returns an error if the note does not exist.

### 4. `delete_note`

Permanently deletes a saved note.

**Input:**
- `id`: Unique UUID of the note

**Output:**
- Note ID
- Deletion status

Returns an error if the note does not exist.

## Tool Design Features

- Zod-based input validation
- Structured output schemas
- MCP tool annotations
- Read-only and destructive operation hints
- Idempotency hints
- Useful error responses
- JSON-formatted tool results
- Persistent KV storage
- UUID-based note identification

## Storage Design

Cloudflare Workers KV is used to store notes.

Each note is stored as a JSON object using its unique ID.

**Key format:**

`note:{uuid}`

**Note structure:**

```json
{
  "id": "unique-uuid",
  "title": "Example Note",
  "content": "Example content",
  "createdAt": "ISO-8601 timestamp"
}
```

## Testing and Verification

### Automated Tests

All four automated tests passed using Vitest.

| Test | Result |
|---|---|
| Create a note | Passed |
| Retrieve a note | Passed |
| List saved notes | Passed |
| Delete a note | Passed |

**Total: 4/4 tests passed.**

TypeScript type checking also completed successfully.

### Claude Integration

Connected the deployed remote MCP server to Claude.

Verified:
- Tool discovery
- Note creation
- Note listing
- Note retrieval
- Note deletion

### ChatGPT Integration

Tested using the Python MCP SDK and OpenAI Responses API.

The existing Step 01 Python virtual environment and API-key configuration were reused.

Successfully executed the following workflow:

1. GPT discovered all four MCP tools.
2. GPT selected `create_note` and created a note.
3. GPT selected `list_notes` and retrieved the saved note.
4. GPT selected `get_note` and retrieved its complete details.
5. GPT selected `delete_note` and deleted the note.
6. GPT called `list_notes` again and verified that zero notes remained.

**Result:** All four MCP tools executed successfully through the OpenAI Responses API.

## Deployment Information

- **Cloudflare Worker:** `learn-mcp-step-02`
- **KV Binding:** `NOTES`
- **Deployment Version ID:** `c163bf64-d5ef-4532-8fc5-9dc4ff974fb1`

## Evidence

- `claude.png` — Claude MCP integration testing.
- `chatgpt.png` — OpenAI Responses API integration testing.

## Completion Summary

Step 02 implements a persistent note-management MCP server with four tools, structured schemas, validation, annotations, and error handling.

The implementation was deployed successfully and verified through automated tests, Claude integration, and ChatGPT using the OpenAI Responses API.