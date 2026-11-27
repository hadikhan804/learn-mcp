
import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

async function callTool(
  name: string,
  args: Record<string, unknown>,
  id: number,
) {
  const request = new Request("http://example.com/mcp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": "2025-11-25",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: {
        name,
        arguments: args,
      },
    }),
  });

  const response = await exports.default.fetch(request);
  const raw = await response.text();

  // Support both JSON and Server-Sent Events responses.
  const dataLine = raw
    .split(/\r?\n/)
    .find((line) => line.startsWith("data:"));

  const payload = JSON.parse(
    dataLine ? dataLine.slice(5).trim() : raw,
  );

  return { status: response.status, payload };
}

describe("MCP Worker", () => {
  it("executes the greet tool", async () => {
    const response = await callTool("greet", { name: "Hadi" }, 1);

    expect(response.status).toBe(200);
    expect(response.payload.result.content[0].text).toBe(
      "Hello, Hadi! Welcome to our MCP server.",
    );
  });

  it("executes the get_time tool", async () => {
    const response = await callTool(
      "get_time",
      { timezone: "Asia/Karachi" },
      2,
    );

    expect(response.status).toBe(200);
    expect(response.payload.result.content[0].text).toContain(
      "Current time in Asia/Karachi:",
    );
  });

  it("handles 20 concurrent greeting requests without mixing results", async () => {
    const names = Array.from(
      { length: 20 },
      (_, index) => `User-${index + 1}`,
    );

    const results = await Promise.all(
      names.map((name, index) =>
        callTool("greet", { name }, index + 1),
      ),
    );

    results.forEach((response, index) => {
      expect(response.status).toBe(200);
      expect(response.payload.result.content[0].text).toBe(
        `Hello, ${names[index]}! Welcome to our MCP server.`,
      );
    });
  });
});
