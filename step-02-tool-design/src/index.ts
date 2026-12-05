import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { env } from "cloudflare:workers";
import { z } from "zod";

const NOTE_PREFIX = "note:";

const noteSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string(),
  createdAt: z.string(),
});

type Note = z.infer<typeof noteSchema>;

function createServer() {
  const server = new McpServer({
    name: "learn-mcp-step-02",
    version: "1.0.0",
  });

  server.registerTool(
    "list_notes",
    {
      title: "List Notes",
      description: "Retrieve all saved notes.",
      inputSchema: z.object({}),
      outputSchema: z.object({
        notes: z.array(noteSchema),
        count: z.number(),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async () => {
      const notes: Note[] = [];
      let cursor: string | undefined;

      do {
        const result = await env.NOTES.list({
          prefix: NOTE_PREFIX,
          limit: 1000,
          cursor,
        });

        for (const key of result.keys) {
          const value = await env.NOTES.get(key.name);

          if (value) {
            try {
              notes.push(noteSchema.parse(JSON.parse(value)));
            } catch {
              // Ignore invalid stored records.
            }
          }
        }

        cursor = result.list_complete ? undefined : result.cursor;
      } while (cursor);

      const output = { notes, count: notes.length };

      return {
        content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
        structuredContent: output,
      };
    }
  );

  server.registerTool(
    "get_note",
    {
      title: "Get Note",
      description: "Retrieve one saved note using its unique ID.",
      inputSchema: z.object({
        id: z.string().uuid().describe("The unique ID of the note"),
      }),
      outputSchema: noteSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ id }) => {
      const value = await env.NOTES.get(`${NOTE_PREFIX}${id}`);

      if (!value) {
        return {
          isError: true,
          content: [{ type: "text", text: `Note not found: ${id}` }],
        };
      }

      const note = noteSchema.parse(JSON.parse(value));

      return {
        content: [{ type: "text", text: JSON.stringify(note, null, 2) }],
        structuredContent: note,
      };
    }
  );

  server.registerTool(
    "create_note",
    {
      title: "Create Note",
      description: "Create and permanently save a note.",
      inputSchema: z.object({
        title: z.string().trim().min(1).max(120),
        content: z.string().trim().min(1).max(10000),
      }),
      outputSchema: noteSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    async ({ title, content }) => {
      const note: Note = {
        id: crypto.randomUUID(),
        title,
        content,
        createdAt: new Date().toISOString(),
      };

      await env.NOTES.put(
        `${NOTE_PREFIX}${note.id}`,
        JSON.stringify(note)
      );

      return {
        content: [{ type: "text", text: `Note created successfully. ID: ${note.id}` }],
        structuredContent: note,
      };
    }
  );

  server.registerTool(
    "delete_note",
    {
      title: "Delete Note",
      description: "Permanently delete a saved note using its unique ID.",
      inputSchema: z.object({
        id: z.string().uuid().describe("The unique ID of the note"),
      }),
      outputSchema: z.object({
        id: z.string(),
        deleted: z.boolean(),
      }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ id }) => {
      const key = `${NOTE_PREFIX}${id}`;
      const existing = await env.NOTES.get(key);

      if (!existing) {
        return {
          isError: true,
          content: [{ type: "text", text: `Note not found: ${id}` }],
        };
      }

      await env.NOTES.delete(key);

      const output = { id, deleted: true };

      return {
        content: [{ type: "text", text: `Note ${id} deleted successfully.` }],
        structuredContent: output,
      };
    }
  );

  return server;
}

const handler = createMcpHandler(createServer);

export default {
  fetch(request, workerEnv, ctx) {
    return handler(request, workerEnv, ctx);
  },
} satisfies ExportedHandler<Env>;


