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
    },
    {
      "type": "function",
      "function": {
        "name": "Write",
        "description": "Write content to a file",
        "parameters": {
          "type": "object",
          "required": ["file_path", "content"],
          "properties": {
            "file_path": {
              "type": "string",
              "description": "The path of the file to write to"
            },
            "content": {
              "type": "string",
              "description": "The content to write to the file"
            }
          }
        }
      }
    },
    {
      "type": "function",
      "function": {
        "name": "Bash",
        "description": "Execute a shell command",
        "parameters": {
          "type": "object",
          "required": ["command"],
          "properties": {
            "command": {
              "type": "string",
              "description": "The command to execute"
            }
          }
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


import { readFile, writeFile } from 'node:fs/promises';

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

async function writeNewFile(filePath: string, content: string): Promise<void> {
  try {
    // Creates 'example.txt' if missing; overwrites if present.
    await writeFile(filePath, content);
    console.log('File written successfully.');
  } catch (err) {
    console.error('Error writing file:', err);
  }
}

const { exec } = require('child_process');
const util = require('util');

// Create a promise-returning version of exec
const execPromise = util.promisify(exec);

async function runCommand(command: string): Promise<any> {
  try {
    console.log('Running command ', command);
    const { stdout, stderr } = await execPromise(command);

    if (stdout) {
      console.log('Running command ', command, stdout);
      return stdout;
    }

    if (stderr) {
      console.log('Running command ', stderr);
      return stderr;
    }
  } catch (error: any) {
    console.error('Error running command ', error);
    return error?.message;
  }
}