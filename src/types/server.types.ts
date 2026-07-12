import type { Server } from '@modelcontextprotocol/sdk/server/index.js';
import type { McpToolDefinition } from './tool.types';

export interface ApiKeyConfig {
  envVar?: string;
  value?: string;
  required?: boolean;
}

export interface CreateMcpServerOptions {
  name: string;
  version: string;
  tools: readonly McpToolDefinition[];
  apiKey?: ApiKeyConfig;
}

export interface ForgeMcpServer {
  server: Server;
  apiKey: string | undefined;
  start(): Promise<void>;
}
