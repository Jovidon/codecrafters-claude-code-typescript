import OpenAI from "openai";
import { ToolName, ToolsDefinitions } from "./tools.definitions.ts";
import { Tools } from "./tools.functions.ts"

async function main() {
  const [, , flag, prompt] = process.argv;
  const apiKey = process.env.OPENROUTER_API_KEY;
  const baseURL =
    process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1";

  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not set");
  }
  if (flag !== "-p" || !prompt) {
    throw new Error("error: -p flag is required");
  }

  const client = new OpenAI({
    apiKey: apiKey,
    baseURL: baseURL,
  });


  const messages: Array<{
    role: 'user' | 'assistant' | 'tool',
    content?: string,
    tool_call_id?: string
  }> = [
    {
      role: 'user',
      content: prompt,
    }
  ]

  while (true) {
    const response = await client.chat.completions.create({
      model: "anthropic/claude-haiku-4.5",
      messages: messages as any,
      tools: ToolsDefinitions
    });

    if (!response.choices || response.choices.length === 0) {
      throw new Error("no choices in response");
    }

    // You can use print statements as follows for debugging, they'll be visible when running tests.
    console.error("Logs from your program will appear here!");

    const choice = response.choices[0];
    const message = choice.message;

    if (message?.content && !message?.tool_calls?.length) {
      console.log(message.content);
    }

    messages.push({
      role: 'assistant',
      content: message.content ?? undefined,
      ...(message.tool_calls ? { tool_calls: message.tool_calls } : {}),
    })

    const tool_calls: any[] = message.tool_calls ?? [];
    if (!tool_calls.length) break;

    type ToolResult = { tool_call_id: string; role: 'tool'; content: string };

    const toolHandlers: Record<ToolName, (args: any, callId: string) => Promise<ToolResult>> = {
      [ToolName.Read]: async ({ file_path }: { file_path: string }, tool_call_id) => ({
        role: 'tool',
        tool_call_id,
        content: await Tools.readFile(file_path),
      }),
      [ToolName.Write]: async ({ file_path, content }: { file_path: string; content: string }, tool_call_id) => {
        await Tools.writeNewFile(file_path, content);
        return { role: 'tool', tool_call_id, content };
      },
      [ToolName.Bash]: async ({ command }: { command: string }, tool_call_id) => ({
        role: 'tool',
        tool_call_id,
        content: await Tools.runCommand(command),
      }),
    };

    for (const call of tool_calls) {
      const handler = toolHandlers[call.function.name as ToolName];
      if (!handler) continue;
      const args = JSON.parse(call.function.arguments);
      messages.push(await handler(args, call.id));
    }
  }
}

main();


