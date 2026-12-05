
import asyncio
from mcp import Client

MCP_SERVER_URL = (
    "https://learn-mcp-step-02.hadikhan-ai.workers.dev/mcp"
)


async def main():
    async with Client(MCP_SERVER_URL) as client:
        # Discover tools exposed by the remote MCP server
        result = await client.list_tools()

        print("\nConnected to Cloudflare MCP server.")

        for tool in result.tools:
            print(f"\nTool: {tool.name}")
            print(f"Description: {tool.description}")
            print(f"Input schema: {tool.input_schema}")


if __name__ == "__main__":
    asyncio.run(main())

