import type { ApiKeyConfig } from '../types';
import {
  API_KEY_ENV_VAR_PLACEHOLDER,
  DEFAULT_API_KEY_ENV_VAR,
  ERROR_MISSING_API_KEY,
} from '../constants';

export const resolveApiKey = (config?: ApiKeyConfig): string | undefined => {
  if (!config) {
    return undefined;
  }
  const envVar = config.envVar ?? DEFAULT_API_KEY_ENV_VAR;
  const resolved = config.value ?? process.env[envVar];
  const required = config.required ?? true;
  if (required && !resolved) {
    throw new Error(
      ERROR_MISSING_API_KEY.replace(API_KEY_ENV_VAR_PLACEHOLDER, envVar)
    );
  }
  return resolved;
};
