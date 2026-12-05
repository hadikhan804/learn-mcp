# Step 03: Resources and Prompts

**Live MCP Server:** https://learn-mcp-step-03.hadikhan-ai.workers.dev/mcp

## Overview

Extended the Step 02 Notes MCP server with the two remaining MCP primitives: Resources and Prompts.

## MCP Tools

The server provides four tools:

- `create_note` â€” Creates and saves a note in Cloudflare KV.
- `list_notes` â€” Lists saved notes with pagination.
- `get_note` â€” Retrieves a note using its UUID.
- `delete_note` â€” Deletes a saved note.

## MCP Resources

- Resource template: `note://{id}`
- Name: `Saved Note`
- MIME type: `text/plain`
- Reads a note from Cloudflare KV using its UUID.
- Returns the note title, content, and creation timestamp.

Resources allow the client to retrieve note data independently of tool execution.

## MCP Prompts

Implemented the `summarize_notes` prompt.

- Optional argument: `tag`
- Without a tag, instructs the model to summarize all saved notes.
- With a tag, instructs the model to find related notes and summarize them.
- The prompt guides the model to use `list_notes`, `get_note`, and note resources.

Note: Notes currently do not have a dedicated tag field. The tag is an instruction to the model, not a database filter.

## Resource Change Notifications

The server calls `handler.notify.resourcesChanged()` after successful note creation and deletion.

Notifications are intended for clients with active resource-list subscriptions. Delivery was not independently verified because the MCP Inspector interface used during testing did not expose a subscription control.

## Testing Results

### Automated Tests

All six tests passed:

- Create note
- Retrieve note
- List notes
- Delete note
- Read note as a resource
- Retrieve summarize_notes prompt with a tag

### MCP Inspector

Verified:
- Resource template listing.
- Reading a note through its resource URI.
- Prompt retrieval without a tag.
- Prompt retrieval with the `testing` tag.
- All four MCP tools.

### Claude

Connected the deployed remote MCP server and verified:
- Note creation and listing.
- Note retrieval.
- Resource reading.
- Note deletion and empty-list verification.

Claude's interface did not support invoking MCP prompts during this test; prompt functionality was verified separately using MCP Inspector.

### ChatGPT Testing Evidence

Screenshots are included in this folder:
- `claude.PNG`
- `chatgpt1.PNG`
- `chatgpt2.PNG`

## Technical Configuration

- Cloudflare Workers
- Cloudflare Workers KV
- TypeScript
- MCP TypeScript SDK
- Zod
- Wrangler
- Vitest

Existing Step 02 KV namespace reused:

`184e1c69111e40d08aa9b50bfae07dc5`

## Deployment

Worker name: `learn-mcp-step-03`

Live endpoint:

https://learn-mcp-step-03.hadikhan-ai.workers.dev/mcp

Deployment version:

`66d5b74b-08a6-4a48-804b-ffb68ef48d05`

## Verification

- [x] Six automated tests passed.
- [x] TypeScript compilation passed.
- [x] Wrangler type generation passed.
- [x] Worker deployed successfully.
- [x] Claude integration tested.
- [x] MCP Inspector resources tested.
- [x] MCP Inspector prompts tested.
- [ ] Resource notification delivery independently verified.
