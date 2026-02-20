import OpenAI from "openai";
import {ChatCompletionMessageToolCall} from "openai/client";
import {ChatCompletionMessageFunctionToolCall} from "openai/resources/chat/completions/completions";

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

  const response = await client.chat.completions.create({
    model: "anthropic/claude-haiku-4.5",
    messages: [{ role: "user", content: prompt }],
    tools: [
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
    ]
  });

  if (!response.choices || response.choices.length === 0) {
    throw new Error("no choices in response");
  }

  // You can use print statements as follows for debugging, they'll be visible when running tests.
  console.error("Logs from your program will appear here!");

  // TODO: Uncomment the lines below to pass the first stage
  if (response.choices[0].message?.content && response.choices[0].message?.content?.length > 0) {
    console.log(response.choices[0].message?.content);
  }

  let a: ChatCompletionMessageFunctionToolCall = response?.choices?.[0]?.message?.tool_calls?.[0];
  let func = a?.function;
  if (func?.name == 'Read') {
    let args = JSON.parse(func?.arguments) as { file_path: string };
    await readMyFile(args?.file_path);
  }
}


import { readFile } from 'node:fs/promises';

async function readMyFile(path: string) {
  try {
    const data = await readFile(path, { encoding: 'utf8' });
    // console.log(data);
    // console.log(data[0])
    process.stdout.write(data.replace(/^\r?\n/, ""));
  } catch (error) {
    console.error('Error reading file:', error);
  }
}
main();
