
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

// Creates a fresh MCP server for every incoming request.
function createServer() {
  const server = new McpServer({
    name: "learn-mcp-step-01",
    version: "1.0.0",
  });

  // Tool 1: greet
  server.registerTool(
    "greet",
    {
      description: "Returns a friendly greeting for the provided name.",
      inputSchema: {
        name: z.string().min(1).describe("Name of the person to greet"),
      },
    },
    async ({ name }) => ({
      content: [
        {
          type: "text",
          text: `Hello, ${name}! Welcome to our MCP server.`,
        },
      ],
    })
  );

  // Tool 2: get_time
  server.registerTool(
    "get_time",
    {
      description:
        "Returns the current date and time for an optional IANA timezone. Defaults to UTC.",
      inputSchema: {
        timezone: z
          .string()
          .optional()
          .describe("IANA timezone, such as Asia/Karachi or America/New_York"),
      },
    },
    async ({ timezone }) => {
      const selectedTimezone = timezone ?? "UTC";
      const now = new Date();

      try {
        const formattedTime = new Intl.DateTimeFormat("en-US", {
          dateStyle: "full",
          timeStyle: "long",
          timeZone: selectedTimezone,
        }).format(now);

        return {
          content: [
            {
              type: "text",
              text: `Current time in ${selectedTimezone}: ${formattedTime}\nISO timestamp: ${now.toISOString()}`,
            },
          ],
        };
      } catch {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Invalid IANA timezone: ${selectedTimezone}`,
            },
          ],
        };
      }
    }
  );

  return server;
}

// Initialize the handler once at module scope.
const handler = createMcpHandler(createServer);

// Cloudflare Worker entry point.
export default {
  fetch(request, env, ctx) {
    return handler(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
