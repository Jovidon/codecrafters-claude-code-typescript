import OpenAI from 'openai';
import { ToolName } from "./tools.definitions.ts";
import { Tools } from "./tools.functions.ts";

type ToolMessage = OpenAI.Chat.ChatCompletionToolMessageParam;
type ToolCall = OpenAI.Chat.ChatCompletionMessageFunctionToolCall;

export class ToolProcessor {
    private handlers = new Map<ToolName, (args: any, tool_call_id: string) => Promise<ToolMessage>>([
        [ToolName.Read, this.handleRead.bind(this)],
        [ToolName.Write, this.handleWrite.bind(this)],
        [ToolName.Bash, this.handleBash.bind(this)],
    ]);

    private async handleRead({ file_path }: { file_path: string }, tool_call_id: string): Promise<ToolMessage> {
        return { role: 'tool', tool_call_id, content: await Tools.readFile(file_path) as string };
    }

    private async handleWrite({ file_path, content }: { file_path: string; content: string }, tool_call_id: string): Promise<ToolMessage> {
        await Tools.writeNewFile(file_path, content);
        return { role: 'tool', tool_call_id, content };
    }

    private async handleBash({ command }: { command: string }, tool_call_id: string): Promise<ToolMessage> {
        return { role: 'tool', tool_call_id, content: await Tools.runCommand(command) };
    }

    async process(tool_calls: ToolCall[]): Promise<ToolMessage[]> {
        const results: ToolMessage[] = [];
        for (const call of tool_calls) {
            const handler = this.handlers.get(call.function.name as ToolName);
            if (!handler) continue;
            results.push(await handler(JSON.parse(call.function.arguments), call.id));
        }
        return results;
    }
}