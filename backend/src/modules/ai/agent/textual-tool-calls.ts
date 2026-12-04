import type { LlmToolCall } from '../providers/ai-llm.provider.js';

/** A tool call a model wrote as text instead of using native tool calling. */
export interface TextualToolCall {
  name: string;
  arguments: unknown;
}

type JsonObject = Record<string, unknown>;

const NAME_KEYS = ['tool', 'name', 'tool_name', 'toolName'] as const;
const ARGUMENT_KEYS = ['arguments', 'args', 'parameters', 'input'] as const;

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * The JSON a reply consists of, if it is nothing but JSON (optionally inside
 * a code fence or <tool_call> tags). Prose that merely contains JSON is not a
 * tool call, which keeps legitimate answers from being misread.
 */
function wholeJsonBody(text: string): string | null {
  let body = text.trim();
  const fenced = /^```[a-zA-Z]*\s*([\s\S]*?)\s*```$/.exec(body);
  if (fenced) body = fenced[1]!.trim();
  const tagged = /^<tool_call>\s*([\s\S]*?)\s*<\/tool_call>$/.exec(body);
  if (tagged) body = tagged[1]!.trim();
  return body.startsWith('{') || body.startsWith('[') ? body : null;
}

function parseArgumentsValue(value: unknown): unknown {
  if (typeof value !== 'string') return value ?? {};
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return undefined;
  }
}

function toToolCall(value: unknown): TextualToolCall | null {
  if (!isObject(value)) return null;
  const candidate = isObject(value['function']) ? value['function'] : value;
  const nameKey = NAME_KEYS.find((key) => typeof candidate[key] === 'string');
  if (!nameKey) return null;
  const argumentKey = ARGUMENT_KEYS.find((key) => key in candidate);
  const args = parseArgumentsValue(argumentKey ? candidate[argumentKey] : {});
  return isObject(args) ? { name: candidate[nameKey] as string, arguments: args } : null;
}

/** Tool calls written as the entire text, or [] when the text is anything else. */
export function parseTextualToolCalls(text: string): TextualToolCall[] {
  const body = wholeJsonBody(text);
  if (!body) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return [];
  }
  const items = Array.isArray(parsed) ? parsed : [parsed];
  const calls = items.map(toToolCall);
  return calls.length > 0 && calls.every((c): c is TextualToolCall => c !== null) ? calls : [];
}

/** True when text meant for the user is actually a tool call and must not be shown. */
export function isToolCallPayload(text: string): boolean {
  return parseTextualToolCalls(text).length > 0;
}

/** Converts textual calls to known tools into regular tool calls the loop can run. */
export function recoverToolCalls(
  text: string,
  knownToolNames: ReadonlySet<string>,
): LlmToolCall[] {
  return parseTextualToolCalls(text)
    .filter((call) => knownToolNames.has(call.name))
    .map((call, index) => ({
      id: `text-call-${index}-${Date.now().toString(36)}`,
      name: call.name,
      arguments: JSON.stringify(call.arguments),
    }));
}
