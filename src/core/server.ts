import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import type {
  CreateMcpServerOptions,
  ForgeMcpServer,
  McpToolDefinition,
  McpToolResult,
} from '../types';
import {
  ERROR_UNKNOWN_TOOL,
  OBJECT_SCHEMA_TYPE,
  UNKNOWN_TOOL_NAME_PLACEHOLDER,
} from '../constants';
import { resolveApiKey } from './apiKey';
import { errorResult } from './textResult';

const toListedTool = (tool: McpToolDefinition) => ({
  name: tool.name,
  description: tool.description,
  inputSchema: {
    ...tool.inputSchema,
    type: OBJECT_SCHEMA_TYPE,
    required: tool.inputSchema.required
      ? [...tool.inputSchema.required]
      : undefined,
  },
});

const toErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const toSdkResult = (result: McpToolResult) => ({
  content: result.content.map((item) => ({ type: item.type, text: item.text })),
  isError: result.isError,
});

export const createMcpServer = (
  options: CreateMcpServerOptions
): ForgeMcpServer => {
  const apiKey = resolveApiKey(options.apiKey);
  const server = new Server(
    { name: options.name, version: options.version },
    { capabilities: { tools: {} } }
  );
  const toolsByName = new Map(
    options.tools.map((tool) => [tool.name, tool])
  );

  server.setRequestHandler(ListToolsRequestSchema, () => ({
    tools: options.tools.map(toListedTool),
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const tool = toolsByName.get(request.params.name);
    if (!tool) {
      return toSdkResult(
        errorResult(
          ERROR_UNKNOWN_TOOL.replace(
            UNKNOWN_TOOL_NAME_PLACEHOLDER,
            request.params.name
          )
        )
      );
    }
    try {
      return toSdkResult(await tool.handler(request.params.arguments ?? {}));
    } catch (error) {
      return toSdkResult(errorResult(toErrorMessage(error)));
    }
  });

  const start = async (): Promise<void> => {
    const transport = new StdioServerTransport();
    await server.connect(transport);
  };

  return { server, apiKey, start };
};
