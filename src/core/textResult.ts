import type { McpToolResult } from '../types';
import { TEXT_CONTENT_TYPE } from '../constants';

export const textResult = (text: string): McpToolResult => ({
  content: [{ type: TEXT_CONTENT_TYPE, text }],
});

export const errorResult = (text: string): McpToolResult => ({
  content: [{ type: TEXT_CONTENT_TYPE, text }],
  isError: true,
});
