
import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

async function callMcp(
  method: string,
  params: Record<string, unknown>,
  id: number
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
      method,
      params,
    }),
  });

  const response = await exports.default.fetch(request);
  const raw = await response.text();
  const dataLine = raw.split(/\r?\n/).find((line) => line.startsWith("data:"));
  const payload = JSON.parse(dataLine ? dataLine.slice(5).trim() : raw);

  return { status: response.status, payload };
}

const callTool = (name: string, args: Record<string, unknown>, id: number) =>
  callMcp("tools/call", { name, arguments: args }, id);

describe("MCP Notes Tools", () => {
  it("creates a note", async () => {
    const response = await callTool("create_note", {
      title: "Test Note",
      content: "Testing notes.",
    }, 1);

    expect(response.status).toBe(200);
    expect(response.payload.result.structuredContent.title).toBe("Test Note");
    expect(response.payload.result.structuredContent.id).toBeDefined();
  });

  it("retrieves a note", async () => {
    const created = await callTool("create_note", {
      title: "Retrieve Test",
      content: "Retrieve this note.",
    }, 2);

    const id = created.payload.result.structuredContent.id;
    const response = await callTool("get_note", { id }, 3);

    expect(response.payload.result.structuredContent.id).toBe(id);
  });

  it("lists saved notes", async () => {
    const created = await callTool("create_note", {
      title: "List Test",
      content: "This note should be listed.",
    }, 4);

    const id = created.payload.result.structuredContent.id;
    const response = await callTool("list_notes", {}, 5);
    const output = response.payload.result.structuredContent;

    expect(output.notes.some((note: { id: string }) => note.id === id)).toBe(true);
  });

  it("deletes a note", async () => {
    const created = await callTool("create_note", {
      title: "Delete Test",
      content: "Delete this note.",
    }, 6);

    const id = created.payload.result.structuredContent.id;
    const response = await callTool("delete_note", { id }, 7);

    expect(response.payload.result.structuredContent.deleted).toBe(true);
  });
});

describe("MCP Resources and Prompts", () => {
  it("reads a note as a resource", async () => {
    const created = await callTool("create_note", {
      title: "Resource Test",
      content: "This note is available as an MCP resource.",
    }, 8);

    const id = created.payload.result.structuredContent.id;

    const response = await callMcp(
      "resources/read",
      { uri: `note://${id}` },
      9
    );

    expect(response.status).toBe(200);
    expect(response.payload.result.contents[0].text).toContain("Resource Test");
    expect(response.payload.result.contents[0].text).toContain(
      "available as an MCP resource"
    );
  });

  it("retrieves the summarize_notes prompt", async () => {
    const response = await callMcp(
      "prompts/get",
      { name: "summarize_notes", arguments: { tag: "testing" } },
      10
    );

    expect(response.status).toBe(200);
    expect(response.payload.result.messages[0].content.text).toContain(
      'related to the tag "testing"'
    );
  });
});
