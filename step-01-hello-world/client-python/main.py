
import asyncio
import json
import os

from dotenv import load_dotenv
from openai import OpenAI
from mcp import Client

# Load API key
load_dotenv(override=True)

api_key = os.getenv("OPENAI_API_KEY")

if not api_key:
    raise ValueError("OPENAI_API_KEY not found in .env")

openai_client = OpenAI(api_key=api_key)

# Cloudflare MCP server
MCP_SERVER_URL = (
    "https://learn-mcp-step-01.hadikhan-ai.workers.dev/mcp"
)

MODEL = "gpt-5.4-mini-2026-03-17"


def convert_mcp_tool(tool):
    """Convert MCP tool schema into OpenAI function format."""

    schema = dict(tool.input_schema)
    schema.pop("$schema", None)

    return {
        "type": "function",
        "name": tool.name,
        "description": tool.description or "",
        "parameters": schema,
    }


async def execute_mcp_tool(mcp_client, tool_call):
    """Execute GPT-selected function through MCP."""

    arguments = json.loads(tool_call.arguments)

    result = await mcp_client.call_tool(
        tool_call.name,
        arguments,
    )

    output = "\n".join(
        block.text
        for block in result.content
        if hasattr(block, "text")
    )

    if result.is_error:
        return f"Tool execution failed: {output}"

    return output


async def main():

    async with Client(MCP_SERVER_URL) as mcp_client:

        # 1. Discover MCP tools
        mcp_result = await mcp_client.list_tools()

        openai_tools = [
            convert_mcp_tool(tool)
            for tool in mcp_result.tools
        ]

        print("Available MCP tools:")

        for tool in openai_tools:
            print(f"- {tool['name']}")

        # 2. Maintain conversation history locally
        conversation = [
            {
                "role": "user",
                "content": "Use get_time to tell me the current time in Asia/Karachi.",
            }
        ]

        # 3. Send request and tools to GPT
        response = openai_client.responses.create(
            model=MODEL,
            instructions=(
                "You are an AI assistant. Use available tools "
                "when appropriate. Never claim a tool was executed "
                "unless it was actually executed."
            ),
            input=conversation,
            tools=openai_tools,
        )

        # 4. Execute GPT-selected tools
        while True:

            function_calls = [
                item
                for item in response.output
                if item.type == "function_call"
            ]

            if not function_calls:
                break

            # Preserve GPT's function-call messages
            conversation.extend(response.output)

            tool_outputs = []

            for tool_call in function_calls:

                print(f"\nGPT selected tool: {tool_call.name}")
                print(f"Arguments: {tool_call.arguments}")

                output = await execute_mcp_tool(
                    mcp_client,
                    tool_call,
                )

                print(f"MCP result: {output}")

                tool_outputs.append({
                    "type": "function_call_output",
                    "call_id": tool_call.call_id,
                    "output": output,
                })

            # 5. Add MCP results to conversation history
            conversation.extend(tool_outputs)

            # 6. Send results back to GPT
            response = openai_client.responses.create(
                model=MODEL,
                input=conversation,
                tools=openai_tools,
            )

        # 7. Display final GPT response
        print("\nGPT Final Response:")
        print(response.output_text)


if __name__ == "__main__":
    asyncio.run(main())
