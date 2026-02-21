import OpenAI from "openai";
import { toolsDefinition } from "./tools.definition.ts";
import { writeNewFile, readMyFile, runCommand } from "./tools.functions.ts"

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
      tools: toolsDefinition
    });

    if (!response.choices || response.choices.length === 0) {
      throw new Error("no choices in response");
    }

    // You can use print statements as follows for debugging, they'll be visible when running tests.
    console.error("Logs from your program will appear here!");

    // TODO: Uncomment the lines below to pass the first stage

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

    // console.log('$$$ ', messages)

    const tool_calls: any[] = message.tool_calls ?? [];
    if (!tool_calls.length) break;

    for (let call of tool_calls) {
      let func = call.function;
      if (func.name === 'Read') {
        let args = JSON.parse(func?.arguments) as { file_path: string };
        const data_of_file = await readMyFile(args?.file_path);
        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: data_of_file,
        })
      } else if (func.name === 'Write') {
        let args = JSON.parse(func?.arguments) as { file_path: string, content: string };
        await writeNewFile(args.file_path, args.content);
        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: args.content
        })
      } else if (func.name === 'Bash') {
        let args = JSON.parse(func?.arguments) as { command: string };
        const commandResponse = await runCommand(args.command);
        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: commandResponse,
        })
      }
    }

    if (message.content && !tool_calls.length) {
      console.log(message.content)
    }
  }
}

main();


