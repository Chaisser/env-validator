// ===== TYPES =====

export type EnvType = 'string' | 'number' | 'boolean' | 'url' | 'email' | 'port' | 'enum' | 'json' | 'regex' | 'date';

export interface EnvSchemaEntry {
  type: EnvType;
  required?: boolean;
  default?: unknown;
  values?: unknown[];
  min?: number;
  max?: number;
  pattern?: RegExp;
  transform?: (value: string) => unknown;
  description?: string;
  sensitive?: boolean;
}

export type EnvSchema = Record<string, EnvSchemaEntry>;

export interface EnvValidationError {
  key: string;
  message: string;
  type: 'missing' | 'invalid' | 'transform';
  value?: string;
}

export interface EnvValidationResult<T = Record<string, unknown>> {
  valid: boolean;
  env: T;
  errors: EnvValidationError[];
}

// ===== PARSE HELPERS =====

export function parseBoolean(value: string): boolean {
  const lower = value.toLowerCase().trim();
  if (['true', '1', 'yes', 'on'].includes(lower)) return true;
  if (['false', '0', 'no', 'off'].includes(lower)) return false;
  throw new Error(`Cannot parse "${value}" as boolean`);
}

export function parseNumber(value: string): number {
  const trimmed = value.trim();
  if (trimmed === '') throw new Error(`Cannot parse "${value}" as number`);
  const num = Number(trimmed);
  if (isNaN(num)) throw new Error(`Cannot parse "${value}" as number`);
  return num;
}

export function parsePort(value: string): number {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new Error(`Cannot parse "${value}" as port (0-65535)`);
  }
  const num = parseInt(trimmed, 10);
  if (num < 0 || num > 65535) {
    throw new Error(`Cannot parse "${value}" as port (0-65535)`);
  }
  return num;
}

export function parseJSON(value: string): unknown {
  try {
    return JSON.parse(value.trim());
  } catch {
    throw new Error(`Cannot parse "${value}" as JSON`);
  }
}

export function parseDate(value: string): Date {
  const date = new Date(value.trim());
  if (isNaN(date.getTime())) {
    throw new Error(`Cannot parse "${value}" as date`);
  }
  return date;
}

// ===== CHECK HELPERS =====

export function isUrl(value: string): boolean {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function isPort(value: string): boolean {
  const num = parseInt(value, 10);
  return String(num) === value.trim() && num >= 0 && num <= 65535;
}

export function isJSON(value: string): boolean {
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}

export function isRegex(value: string): boolean {
  try {
    new RegExp(value);
    return true;
  } catch {
    return false;
  }
}

export function isDate(value: string): boolean {
  const date = new Date(value);
  return !isNaN(date.getTime());
}

// ===== SINGLE VALUE VALIDATION =====

export function validateValue(
  key: string,
  entry: EnvSchemaEntry,
  rawValue: string | undefined
): { value: unknown; error: EnvValidationError | null } {
  if (rawValue === undefined || rawValue === '') {
    if (entry.required && entry.default === undefined) {
      return {
        value: undefined,
        error: { key, message: `"${key}" is required but not set`, type: 'missing' }
      };
    }
    return { value: entry.default, error: null };
  }

  let value: unknown = rawValue;

  switch (entry.type) {
    case 'string':
      if (entry.pattern && !entry.pattern.test(rawValue)) {
        return {
          value: rawValue,
          error: { key, message: `"${key}" does not match pattern ${entry.pattern}`, type: 'invalid', value: rawValue }
        };
      }
      value = rawValue;
      break;

    case 'number': {
      const num = Number(rawValue);
      if (isNaN(num)) {
        return {
          value: rawValue,
          error: { key, message: `"${key}" is not a valid number`, type: 'invalid', value: rawValue }
        };
      }
      if (entry.min !== undefined && num < entry.min) {
        return {
          value: num,
          error: { key, message: `"${key}" must be >= ${entry.min}`, type: 'invalid', value: rawValue }
        };
      }
      if (entry.max !== undefined && num > entry.max) {
        return {
          value: num,
          error: { key, message: `"${key}" must be <= ${entry.max}`, type: 'invalid', value: rawValue }
        };
      }
      value = num;
      break;
    }

    case 'boolean':
      try {
        value = parseBoolean(rawValue);
      } catch {
        return {
          value: rawValue,
          error: { key, message: `"${key}" is not a valid boolean`, type: 'invalid', value: rawValue }
        };
      }
      break;

    case 'url':
      if (!isUrl(rawValue)) {
        return {
          value: rawValue,
          error: { key, message: `"${key}" is not a valid URL`, type: 'invalid', value: rawValue }
        };
      }
      value = rawValue;
      break;

    case 'email':
      if (!isEmail(rawValue)) {
        return {
          value: rawValue,
          error: { key, message: `"${key}" is not a valid email`, type: 'invalid', value: rawValue }
        };
      }
      value = rawValue;
      break;

    case 'port': {
      const portNum = parseInt(rawValue, 10);
      if (isNaN(portNum) || portNum < 0 || portNum > 65535) {
        return {
          value: rawValue,
          error: { key, message: `"${key}" is not a valid port (0-65535)`, type: 'invalid', value: rawValue }
        };
      }
      value = portNum;
      break;
    }

    case 'enum':
      if (!entry.values || !entry.values.includes(rawValue)) {
        return {
          value: rawValue,
          error: {
            key,
            message: `"${key}" must be one of: ${(entry.values || []).join(', ')}`,
            type: 'invalid',
            value: rawValue
          }
        };
      }
      value = rawValue;
      break;

    case 'json':
      try {
        value = parseJSON(rawValue);
      } catch {
        return {
          value: rawValue,
          error: { key, message: `"${key}" is not valid JSON`, type: 'invalid', value: rawValue }
        };
      }
      break;

    case 'regex':
      if (!isRegex(rawValue)) {
        return {
          value: rawValue,
          error: { key, message: `"${key}" is not a valid regex`, type: 'invalid', value: rawValue }
        };
      }
      value = rawValue;
      break;

    case 'date':
      if (!isDate(rawValue)) {
        return {
          value: rawValue,
          error: { key, message: `"${key}" is not a valid date`, type: 'invalid', value: rawValue }
        };
      }
      value = new Date(rawValue);
      break;
  }

  if (entry.transform && value !== undefined) {
    try {
      value = entry.transform(rawValue);
    } catch (e) {
      return {
        value,
        error: {
          key,
          message: `"${key}" transform failed: ${(e as Error).message}`,
          type: 'transform',
          value: rawValue
        }
      };
    }
  }

  return { value, error: null };
}

// ===== FULL SCHEMA VALIDATION =====

function getSourceEnv(env?: Record<string, string | undefined>): Record<string, string | undefined> {
  if (env) return env;
  if (typeof process !== 'undefined' && process.env) return process.env as Record<string, string | undefined>;
  return {};
}

export function validateEnv<T = Record<string, unknown>>(
  schema: EnvSchema,
  env?: Record<string, string | undefined>
): EnvValidationResult<T> {
  const source = getSourceEnv(env);
  const result: Record<string, unknown> = {};
  const errors: EnvValidationError[] = [];

  for (const key in schema) {
    const entry = schema[key];
    const { value, error } = validateValue(key, entry, source[key]);

    if (error) {
      errors.push(error);
    }
    result[key] = value;
  }

  return {
    valid: errors.length === 0,
    env: result as T,
    errors
  };
}

export function validateEnvOrThrow<T = Record<string, unknown>>(
  schema: EnvSchema,
  env?: Record<string, string | undefined>
): T {
  const result = validateEnv<T>(schema, env);
  if (!result.valid) {
    const messages = result.errors.map(e => e.message).join('\n');
    throw new Error(`Environment validation failed:\n${messages}`);
  }
  return result.env;
}

export function parseEnv<T = Record<string, unknown>>(
  schema: EnvSchema,
  env?: Record<string, string | undefined>
): T {
  return validateEnvOrThrow<T>(schema, env);
}

// ===== CHECK FUNCTIONS =====

export function isEnvValid(
  schema: EnvSchema,
  env?: Record<string, string | undefined>
): boolean {
  return validateEnv(schema, env).valid;
}

export function getEnvErrors(
  schema: EnvSchema,
  env?: Record<string, string | undefined>
): EnvValidationError[] {
  return validateEnv(schema, env).errors;
}

export function hasEnvKey(
  key: string,
  env?: Record<string, string | undefined>
): boolean {
  const source = getSourceEnv(env);
  return key in source && source[key] !== undefined && source[key] !== '';
}

// ===== SCHEMA INSPECTION =====

export function getSchemaKeys(schema: EnvSchema): string[] {
  return Object.keys(schema);
}

export function getRequiredKeys(schema: EnvSchema): string[] {
  return Object.keys(schema).filter(key => schema[key].required);
}

export function getOptionalKeys(schema: EnvSchema): string[] {
  return Object.keys(schema).filter(key => !schema[key].required);
}

export function getSensitiveKeys(schema: EnvSchema): string[] {
  return Object.keys(schema).filter(key => schema[key].sensitive);
}

export function getEnvDefaults(schema: EnvSchema): Record<string, unknown> {
  const defaults: Record<string, unknown> = {};
  for (const key in schema) {
    if (schema[key].default !== undefined) {
      defaults[key] = schema[key].default;
    }
  }
  return defaults;
}

export function getEnvDocumentation(schema: EnvSchema): string[] {
  const lines: string[] = [];
  for (const key in schema) {
    const entry = schema[key];
    const req = entry.required ? 'required' : 'optional';
    const def = entry.default !== undefined ? ` (default: ${JSON.stringify(entry.default)})` : '';
    const desc = entry.description ? ` - ${entry.description}` : '';
    const vals = entry.values ? ` [${entry.values.join('|')}]` : '';
    lines.push(`${key} (${entry.type}, ${req}${def})${vals}${desc}`);
  }
  return lines;
}

// ===== SCHEMA MANIPULATION =====

export function mergeSchemas(...schemas: EnvSchema[]): EnvSchema {
  return Object.assign({}, ...schemas);
}

export function extendSchema(base: EnvSchema, extension: EnvSchema): EnvSchema {
  return { ...base, ...extension };
}

export function pickSchema(schema: EnvSchema, keys: string[]): EnvSchema {
  const result: EnvSchema = {};
  for (const key of keys) {
    if (key in schema) {
      result[key] = schema[key];
    }
  }
  return result;
}

export function omitSchema(schema: EnvSchema, keys: string[]): EnvSchema {
  const result: EnvSchema = {};
  const keySet = new Set(keys);
  for (const key in schema) {
    if (!keySet.has(key)) {
      result[key] = schema[key];
    }
  }
  return result;
}

export function partialSchema(schema: EnvSchema): EnvSchema {
  const result: EnvSchema = {};
  for (const key in schema) {
    result[key] = { ...schema[key], required: false };
  }
  return result;
}

export function requiredSchema(schema: EnvSchema): EnvSchema {
  const result: EnvSchema = {};
  for (const key in schema) {
    result[key] = { ...schema[key], required: true };
  }
  return result;
}

// ===== ENV MANIPULATION =====

export function maskEnv(
  env: Record<string, unknown>,
  sensitiveKeys?: string[]
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  const keys = new Set(sensitiveKeys);
  for (const key in env) {
    if (keys.has(key)) {
      const val = String(env[key]);
      result[key] = val.length <= 4 ? '****' : val.slice(0, 2) + '****' + val.slice(-2);
    } else {
      result[key] = env[key];
    }
  }
  return result;
}

export function redactEnv(
  env: Record<string, unknown>,
  keys: string[]
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  const keySet = new Set(keys);
  for (const key in env) {
    result[key] = keySet.has(key) ? '[REDACTED]' : env[key];
  }
  return result;
}

export function sanitizeEnv(
  env: Record<string, unknown>
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key in env) {
    if (env[key] !== undefined && env[key] !== null) {
      result[key] = env[key];
    }
  }
  return result;
}

// ===== .ENV FILE PARSING =====

export function parseEnvFile(content: string): Record<string, string> {
  const result: Record<string, string> = {};
  const lines = content.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;

    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();

    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    } else {
      const commentIdx = value.indexOf(' #');
      if (commentIdx !== -1) {
        value = value.slice(0, commentIdx).trim();
      }
    }

    result[key] = value;
  }

  return result;
}

// ===== ERROR FORMATTING =====

export function formatErrors(errors: EnvValidationError[]): string {
  return errors.map(e => `  [${e.type}] ${e.key}: ${e.message}`).join('\n');
}

export function createErrorReport(result: EnvValidationResult): string {
  if (result.valid) return 'Environment is valid.';
  const lines = ['Environment validation failed:', ''];
  for (const error of result.errors) {
    lines.push(`  [${error.type.toUpperCase()}] ${error.key}: ${error.message}`);
    if (error.value !== undefined) {
      lines.push(`    Value: "${error.value}"`);
    }
  }
  return lines.join('\n');
}

// ===== DIFF =====

export function diffEnv(
  schema: EnvSchema,
  env?: Record<string, string | undefined>
): { missing: string[]; extra: string[]; valid: string[] } {
  const source = getSourceEnv(env);
  const schemaKeys = new Set(Object.keys(schema));
  const envKeys = new Set(Object.keys(source));

  const missing = Object.keys(schema).filter(
    k => !envKeys.has(k) || source[k] === undefined || source[k] === ''
  );
  const extra = Object.keys(source).filter(k => !schemaKeys.has(k));
  const valid = Object.keys(schema).filter(
    k => envKeys.has(k) && source[k] !== undefined && source[k] !== ''
  );

  return { missing, extra, valid };
}

// ===== STRICT VALIDATION =====

export function validateEnvStrict<T = Record<string, unknown>>(
  schema: EnvSchema,
  env?: Record<string, string | undefined>
): EnvValidationResult<T> & { extraKeys: string[] } {
  const result = validateEnv<T>(schema, env);
  const source = getSourceEnv(env);
  const schemaKeys = new Set(Object.keys(schema));
  const extraKeys = Object.keys(source).filter(k => !schemaKeys.has(k));

  return {
    ...result,
    valid: result.valid && extraKeys.length === 0,
    extraKeys
  };
}
