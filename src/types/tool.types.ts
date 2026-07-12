import type { JsonSchema } from './schema.types';

export interface McpToolContent {
  type: 'text';
  text: string;
}

export interface McpToolResult {
  content: McpToolContent[];
  isError?: boolean;
}

export type McpToolHandler = (
  args: Record<string, unknown>
) => Promise<McpToolResult> | McpToolResult;

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: JsonSchema;
  handler: McpToolHandler;
}
