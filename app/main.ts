import OpenAI from "openai";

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

  const tools: any = [
    {
      "type": "function",
      "function": {
        "name": "Read",
        "description": "Read and return the contents of a file",
        "parameters": {
          "type": "object",
          "properties": {
            "file_path": {
              "type": "string",
              "description": "The path to the file to read"
            }
          },
          "required": ["file_path"]
        }
      }
    }
  ];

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
      tools: tools
    });

    if (!response.choices || response.choices.length === 0) {
      throw new Error("no choices in response");
    }

    // You can use print statements as follows for debugging, they'll be visible when running tests.
    console.error("Logs from your program will appear here!");

    // TODO: Uncomment the lines below to pass the first stage
    // if (response.choices[0].message?.content && response.choices[0].message?.content?.length > 0) {
    //   console.log(response.choices[0].message?.content);
    // }

    const choice = response.choices[0];
    const message = choice.message;
    messages.push({
      role: 'assistant',
      content: message.content ?? undefined,
      ...(message.tool_calls ? { tool_calls: message.tool_calls } : {}),
    })
    // console.log('+++ ', message.content)

    // console.log('*** ' , message.tool_calls)


    const tool_calls: any[] = message.tool_calls ?? [];
    if (!tool_calls.length ) break;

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
      }
    }

    if (message.content) {
      console.log(message.content)
    }
    // console.log('my ', messages);
  }
}


import { readFile } from 'node:fs/promises';

async function readMyFile(path: string) {
  try {
    const data = await readFile(path, { encoding: 'utf8' });
    // process.stdout.write(data);
    // console.log(data)
    return data;
  } catch (error) {
    console.error('Error reading file:', error);
  }
}
main();
