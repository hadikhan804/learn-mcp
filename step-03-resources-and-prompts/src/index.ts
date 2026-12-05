
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/server";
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
    name: "learn-mcp-step-03",
    version: "1.0.0",
  });

  // TOOL 1: List notes
  server.registerTool(
    "list_notes",
    {
      title: "List Notes",
      description: "List saved notes with pagination.",
      inputSchema: z.object({
        limit: z.number().int().min(1).max(100).default(20),
        cursor: z.string().optional(),
      }),
    },
    async ({ limit, cursor }) => {
      const result = await env.NOTES.list({
        prefix: NOTE_PREFIX,
        limit,
        cursor,
      });

      const notes: Note[] = [];

      for (const key of result.keys) {
        const value = await env.NOTES.get(key.name);
        if (!value) continue;

        const parsed = noteSchema.safeParse(JSON.parse(value));
        if (parsed.success) notes.push(parsed.data);
      }

      const output = {
        notes,
        cursor: result.list_complete ? null : result.cursor,
      };

      return {
        content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
        structuredContent: output,
      };
    }
  );

  // TOOL 2: Get a note
  server.registerTool(
    "get_note",
    {
      title: "Get Note",
      description: "Retrieve a note using its ID.",
      inputSchema: z.object({
        id: z.string().uuid(),
      }),
    },
    async ({ id }) => {
      const value = await env.NOTES.get(`${NOTE_PREFIX}${id}`);

      if (!value) {
        return {
          content: [{ type: "text", text: `Note ${id} not found.` }],
          isError: true,
        };
      }

      const note = noteSchema.parse(JSON.parse(value));

      return {
        content: [{ type: "text", text: JSON.stringify(note, null, 2) }],
        structuredContent: note,
      };
    }
  );

  // TOOL 3: Create a note
  server.registerTool(
    "create_note",
    {
      title: "Create Note",
      description: "Create and save a new note.",
      inputSchema: z.object({
        title: z.string().min(1),
        content: z.string().min(1),
      }),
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

      handler.notify.resourcesChanged();

      return {
        content: [{ type: "text", text: JSON.stringify(note, null, 2) }],
        structuredContent: note,
      };
    }
  );

  // TOOL 4: Delete a note
  server.registerTool(
    "delete_note",
    {
      title: "Delete Note",
      description: "Delete a note using its ID.",
      inputSchema: z.object({
        id: z.string().uuid(),
      }),
    },
    async ({ id }) => {
      const key = `${NOTE_PREFIX}${id}`;
      const value = await env.NOTES.get(key);

      if (!value) {
        return {
          content: [{ type: "text", text: `Note ${id} not found.` }],
          isError: true,
        };
      }

      await env.NOTES.delete(key);

      handler.notify.resourcesChanged();

      const output = { id, deleted: true };

      return {
        content: [{ type: "text", text: JSON.stringify(output) }],
        structuredContent: output,
      };
    }
  );

  // RESOURCE: Dynamic note resource template
  server.registerResource(
    "note",
    new ResourceTemplate("note://{id}", {
      list: undefined,
    }),
    {
      title: "Saved Note",
      description: "Read a saved note using its unique ID.",
      mimeType: "text/plain",
    },
    async (uri, variables) => {
      const id = String(variables.id);
      const value = await env.NOTES.get(`${NOTE_PREFIX}${id}`);

      if (!value) {
        throw new Error(`Note ${id} not found.`);
      }

      const note = noteSchema.parse(JSON.parse(value));

      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "text/plain",
            text: `Title: ${note.title}\n\n${note.content}\n\nCreated: ${note.createdAt}`,
          },
        ],
      };
    }
  );

  // PROMPT: Summarize notes
  server.registerPrompt(
    "summarize_notes",
    {
      title: "Summarize Notes",
      description: "Summarize saved notes, optionally filtered by tag.",
      argsSchema: z.object({
        tag: z.string().optional().describe("Optional tag to filter notes."),
      }),
    },
    ({ tag }) => ({
      messages: [
        {
          role: "user" as const,
          content: {
            type: "text" as const,
            text: tag
              ? `Use the list_notes tool to find notes related to the tag "${tag}". Read relevant notes using their note:// resource URIs or get_note. Then provide a concise summary of the findings.`
              : "Use the list_notes tool to find all saved notes. Read relevant notes using their note:// resource URIs or get_note. Then provide a concise summary of the findings.",
          },
        },
      ],
    })
  );

  return server;
}

const handler = createMcpHandler(createServer);

export default {
  fetch: handler,
};
