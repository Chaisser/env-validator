import { describe, it, expect } from 'vitest';
import {
  parseBoolean,
  parseNumber,
  parsePort,
  parseJSON,
  parseDate,
  isUrl,
  isEmail,
  isPort,
  isJSON,
  isRegex,
  isDate,
  validateValue,
  validateEnv,
  validateEnvOrThrow,
  parseEnv,
  isEnvValid,
  getEnvErrors,
  hasEnvKey,
  getSchemaKeys,
  getRequiredKeys,
  getOptionalKeys,
  getSensitiveKeys,
  getEnvDefaults,
  getEnvDocumentation,
  mergeSchemas,
  extendSchema,
  pickSchema,
  omitSchema,
  partialSchema,
  requiredSchema,
  maskEnv,
  redactEnv,
  sanitizeEnv,
  parseEnvFile,
  formatErrors,
  createErrorReport,
  diffEnv,
  validateEnvStrict,
  type EnvSchema
} from '../src/index';

// ===== PARSE HELPERS =====

describe('parseBoolean', () => {
  it('parses truthy values', () => {
    expect(parseBoolean('true')).toBe(true);
    expect(parseBoolean('1')).toBe(true);
    expect(parseBoolean('yes')).toBe(true);
    expect(parseBoolean('on')).toBe(true);
    expect(parseBoolean('TRUE')).toBe(true);
    expect(parseBoolean('Yes')).toBe(true);
  });

  it('parses falsy values', () => {
    expect(parseBoolean('false')).toBe(false);
    expect(parseBoolean('0')).toBe(false);
    expect(parseBoolean('no')).toBe(false);
    expect(parseBoolean('off')).toBe(false);
    expect(parseBoolean('FALSE')).toBe(false);
  });

  it('throws for invalid values', () => {
    expect(() => parseBoolean('maybe')).toThrow();
    expect(() => parseBoolean('2')).toThrow();
    expect(() => parseBoolean('')).toThrow();
  });
});

describe('parseNumber', () => {
  it('parses valid numbers', () => {
    expect(parseNumber('42')).toBe(42);
    expect(parseNumber('3.14')).toBe(3.14);
    expect(parseNumber('-10')).toBe(-10);
    expect(parseNumber('0')).toBe(0);
  });

  it('throws for non-numbers', () => {
    expect(() => parseNumber('abc')).toThrow();
    expect(() => parseNumber('')).toThrow();
  });
});

describe('parsePort', () => {
  it('parses valid ports', () => {
    expect(parsePort('0')).toBe(0);
    expect(parsePort('80')).toBe(80);
    expect(parsePort('443')).toBe(443);
    expect(parsePort('65535')).toBe(65535);
  });

  it('throws for invalid ports', () => {
    expect(() => parsePort('-1')).toThrow();
    expect(() => parsePort('65536')).toThrow();
    expect(() => parsePort('abc')).toThrow();
    expect(() => parsePort('3.14')).toThrow();
  });
});

describe('parseJSON', () => {
  it('parses valid JSON', () => {
    expect(parseJSON('{"a":1}')).toEqual({ a: 1 });
    expect(parseJSON('[1,2,3]')).toEqual([1, 2, 3]);
    expect(parseJSON('"hello"')).toBe('hello');
    expect(parseJSON('null')).toBe(null);
  });

  it('throws for invalid JSON', () => {
    expect(() => parseJSON('{invalid}')).toThrow();
    expect(() => parseJSON('undefined')).toThrow();
  });
});

describe('parseDate', () => {
  it('parses valid dates', () => {
    const date = parseDate('2024-01-15');
    expect(date.getFullYear()).toBe(2024);
    expect(date.getMonth()).toBe(0);
    expect(date.getDate()).toBe(15);
  });

  it('throws for invalid dates', () => {
    expect(() => parseDate('not-a-date')).toThrow();
  });
});

// ===== CHECK HELPERS =====

describe('isUrl', () => {
  it('returns true for valid URLs', () => {
    expect(isUrl('https://example.com')).toBe(true);
    expect(isUrl('http://localhost:3000')).toBe(true);
    expect(isUrl('ftp://files.example.com')).toBe(true);
  });

  it('returns false for invalid URLs', () => {
    expect(isUrl('not-a-url')).toBe(false);
    expect(isUrl('')).toBe(false);
    expect(isUrl('example')).toBe(false);
  });
});

describe('isEmail', () => {
  it('returns true for valid emails', () => {
    expect(isEmail('user@example.com')).toBe(true);
    expect(isEmail('a.b+c@domain.co')).toBe(true);
  });

  it('returns false for invalid emails', () => {
    expect(isEmail('user@')).toBe(false);
    expect(isEmail('@domain.com')).toBe(false);
    expect(isEmail('plaintext')).toBe(false);
    expect(isEmail('user@domain')).toBe(false);
  });
});

describe('isPort', () => {
  it('returns true for valid ports', () => {
    expect(isPort('0')).toBe(true);
    expect(isPort('80')).toBe(true);
    expect(isPort('65535')).toBe(true);
  });

  it('returns false for invalid ports', () => {
    expect(isPort('-1')).toBe(false);
    expect(isPort('65536')).toBe(false);
    expect(isPort('abc')).toBe(false);
    expect(isPort('3.14')).toBe(false);
  });
});

describe('isJSON', () => {
  it('returns true for valid JSON', () => {
    expect(isJSON('{"key":"value"}')).toBe(true);
    expect(isJSON('[1,2]')).toBe(true);
    expect(isJSON('true')).toBe(true);
  });

  it('returns false for invalid JSON', () => {
    expect(isJSON('{bad}')).toBe(false);
    expect(isJSON('undefined')).toBe(false);
  });
});

describe('isRegex', () => {
  it('returns true for valid regex', () => {
    expect(isRegex('^abc$')).toBe(true);
    expect(isRegex('[0-9]+')).toBe(true);
  });

  it('returns false for invalid regex', () => {
    expect(isRegex('[invalid')).toBe(false);
    expect(isRegex('(unclosed')).toBe(false);
  });
});

describe('isDate', () => {
  it('returns true for valid dates', () => {
    expect(isDate('2024-01-15')).toBe(true);
    expect(isDate('Jan 15 2024')).toBe(true);
  });

  it('returns false for invalid dates', () => {
    expect(isDate('not a date')).toBe(false);
  });
});

// ===== VALIDATE VALUE =====

describe('validateValue', () => {
  it('validates string type', () => {
    const { value, error } = validateValue('NAME', { type: 'string', required: true }, 'hello');
    expect(value).toBe('hello');
    expect(error).toBeNull();
  });

  it('validates string with pattern', () => {
    const { error } = validateValue('NAME', { type: 'string', pattern: /^[a-z]+$/ }, 'hello');
    expect(error).toBeNull();

    const fail = validateValue('NAME', { type: 'string', pattern: /^[a-z]+$/ }, 'Hello123');
    expect(fail.error).not.toBeNull();
    expect(fail.error?.type).toBe('invalid');
  });

  it('validates number type', () => {
    const { value, error } = validateValue('PORT', { type: 'number' }, '3000');
    expect(value).toBe(3000);
    expect(error).toBeNull();
  });

  it('validates number min/max', () => {
    const ok = validateValue('VAL', { type: 'number', min: 1, max: 100 }, '50');
    expect(ok.error).toBeNull();

    const low = validateValue('VAL', { type: 'number', min: 1 }, '0');
    expect(low.error?.type).toBe('invalid');

    const high = validateValue('VAL', { type: 'number', max: 100 }, '200');
    expect(high.error?.type).toBe('invalid');
  });

  it('validates boolean type', () => {
    const { value } = validateValue('DEBUG', { type: 'boolean' }, 'true');
    expect(value).toBe(true);

    const { value: v2 } = validateValue('DEBUG', { type: 'boolean' }, '0');
    expect(v2).toBe(false);
  });

  it('validates url type', () => {
    const ok = validateValue('URL', { type: 'url' }, 'https://example.com');
    expect(ok.error).toBeNull();

    const fail = validateValue('URL', { type: 'url' }, 'not-a-url');
    expect(fail.error?.type).toBe('invalid');
  });

  it('validates email type', () => {
    const ok = validateValue('EMAIL', { type: 'email' }, 'user@example.com');
    expect(ok.error).toBeNull();

    const fail = validateValue('EMAIL', { type: 'email' }, 'bad-email');
    expect(fail.error?.type).toBe('invalid');
  });

  it('validates port type', () => {
    const { value } = validateValue('PORT', { type: 'port' }, '443');
    expect(value).toBe(443);

    const fail = validateValue('PORT', { type: 'port' }, '99999');
    expect(fail.error?.type).toBe('invalid');
  });

  it('validates enum type', () => {
    const ok = validateValue('ENV', { type: 'enum', values: ['dev', 'prod'] }, 'dev');
    expect(ok.error).toBeNull();

    const fail = validateValue('ENV', { type: 'enum', values: ['dev', 'prod'] }, 'staging');
    expect(fail.error?.type).toBe('invalid');
  });

  it('validates json type', () => {
    const { value } = validateValue('CONFIG', { type: 'json' }, '{"key":"val"}');
    expect(value).toEqual({ key: 'val' });

    const fail = validateValue('CONFIG', { type: 'json' }, '{bad}');
    expect(fail.error?.type).toBe('invalid');
  });

  it('validates regex type', () => {
    const ok = validateValue('PATTERN', { type: 'regex' }, '^abc$');
    expect(ok.error).toBeNull();

    const fail = validateValue('PATTERN', { type: 'regex' }, '[invalid');
    expect(fail.error?.type).toBe('invalid');
  });

  it('validates date type', () => {
    const { value } = validateValue('DATE', { type: 'date' }, '2024-01-15');
    expect(value).toBeInstanceOf(Date);

    const fail = validateValue('DATE', { type: 'date' }, 'not-a-date');
    expect(fail.error?.type).toBe('invalid');
  });

  it('returns error for missing required fields', () => {
    const { error } = validateValue('KEY', { type: 'string', required: true }, undefined);
    expect(error?.type).toBe('missing');
  });

  it('returns default for missing optional fields', () => {
    const { value, error } = validateValue('KEY', { type: 'string', default: 'fallback' }, undefined);
    expect(value).toBe('fallback');
    expect(error).toBeNull();
  });

  it('applies transform function', () => {
    const { value } = validateValue(
      'KEY',
      { type: 'string', transform: (v) => v.toUpperCase() },
      'hello'
    );
    expect(value).toBe('HELLO');
  });

  it('returns transform error on failure', () => {
    const { error } = validateValue(
      'KEY',
      { type: 'string', transform: () => { throw new Error('boom'); } },
      'hello'
    );
    expect(error?.type).toBe('transform');
  });
});

// ===== VALIDATE ENV =====

describe('validateEnv', () => {
  const schema: EnvSchema = {
    DATABASE_URL: { type: 'string', required: true },
    PORT: { type: 'number', default: 3000 },
    DEBUG: { type: 'boolean', default: false },
    NODE_ENV: { type: 'enum', values: ['development', 'production', 'test'], default: 'development' }
  };

  it('validates a complete valid env', () => {
    const result = validateEnv(schema, {
      DATABASE_URL: 'postgres://localhost/db',
      PORT: '5432',
      DEBUG: 'true',
      NODE_ENV: 'production'
    });

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.env.DATABASE_URL).toBe('postgres://localhost/db');
    expect(result.env.PORT).toBe(5432);
    expect(result.env.DEBUG).toBe(true);
    expect(result.env.NODE_ENV).toBe('production');
  });

  it('applies defaults for missing optional fields', () => {
    const result = validateEnv(schema, {
      DATABASE_URL: 'postgres://localhost/db'
    });

    expect(result.valid).toBe(true);
    expect(result.env.PORT).toBe(3000);
    expect(result.env.DEBUG).toBe(false);
    expect(result.env.NODE_ENV).toBe('development');
  });

  it('reports missing required fields', () => {
    const result = validateEnv(schema, {});
    expect(result.valid).toBe(false);
    expect(result.errors[0].key).toBe('DATABASE_URL');
    expect(result.errors[0].type).toBe('missing');
  });

  it('reports invalid values', () => {
    const result = validateEnv(schema, {
      DATABASE_URL: 'postgres://localhost/db',
      PORT: 'abc'
    });
    expect(result.valid).toBe(false);
    expect(result.errors[0].key).toBe('PORT');
    expect(result.errors[0].type).toBe('invalid');
  });

  it('reports multiple errors', () => {
    const result = validateEnv(schema, {
      PORT: 'not-a-number',
      NODE_ENV: 'invalid'
    });
    expect(result.errors.length).toBeGreaterThanOrEqual(2);
  });
});

describe('validateEnvOrThrow', () => {
  const schema: EnvSchema = {
    API_KEY: { type: 'string', required: true }
  };

  it('returns env on success', () => {
    const env = validateEnvOrThrow(schema, { API_KEY: 'secret' });
    expect(env.API_KEY).toBe('secret');
  });

  it('throws on validation failure', () => {
    expect(() => validateEnvOrThrow(schema, {})).toThrow('Environment validation failed');
  });
});

describe('parseEnv', () => {
  it('is an alias for validateEnvOrThrow', () => {
    const schema: EnvSchema = { KEY: { type: 'number' } };
    const env = parseEnv(schema, { KEY: '42' });
    expect(env.KEY).toBe(42);
  });
});

describe('isEnvValid', () => {
  it('returns true for valid env', () => {
    expect(isEnvValid({ KEY: { type: 'string' } }, { KEY: 'val' })).toBe(true);
  });

  it('returns false for invalid env', () => {
    expect(isEnvValid({ KEY: { type: 'number' } }, { KEY: 'abc' })).toBe(false);
  });
});

describe('getEnvErrors', () => {
  it('returns empty array for valid env', () => {
    expect(getEnvErrors({ KEY: { type: 'string' } }, { KEY: 'val' })).toEqual([]);
  });

  it('returns errors for invalid env', () => {
    const errors = getEnvErrors({ KEY: { type: 'number' } }, { KEY: 'abc' });
    expect(errors.length).toBe(1);
    expect(errors[0].key).toBe('KEY');
  });
});

describe('hasEnvKey', () => {
  it('returns true for existing non-empty key', () => {
    expect(hasEnvKey('KEY', { KEY: 'val' })).toBe(true);
  });

  it('returns false for missing key', () => {
    expect(hasEnvKey('KEY', {})).toBe(false);
  });

  it('returns false for empty string value', () => {
    expect(hasEnvKey('KEY', { KEY: '' })).toBe(false);
  });
});

// ===== SCHEMA INSPECTION =====

describe('getSchemaKeys', () => {
  it('returns all schema keys', () => {
    const schema: EnvSchema = {
      A: { type: 'string' },
      B: { type: 'number' },
      C: { type: 'boolean' }
    };
    expect(getSchemaKeys(schema)).toEqual(['A', 'B', 'C']);
  });
});

describe('getRequiredKeys', () => {
  it('returns only required keys', () => {
    const schema: EnvSchema = {
      REQUIRED: { type: 'string', required: true },
      OPTIONAL: { type: 'string' },
      ALSO_REQUIRED: { type: 'number', required: true }
    };
    expect(getRequiredKeys(schema)).toEqual(['REQUIRED', 'ALSO_REQUIRED']);
  });
});

describe('getOptionalKeys', () => {
  it('returns only optional keys', () => {
    const schema: EnvSchema = {
      REQUIRED: { type: 'string', required: true },
      OPTIONAL: { type: 'string' }
    };
    expect(getOptionalKeys(schema)).toEqual(['OPTIONAL']);
  });
});

describe('getSensitiveKeys', () => {
  it('returns only sensitive keys', () => {
    const schema: EnvSchema = {
      API_KEY: { type: 'string', sensitive: true },
      PORT: { type: 'number' },
      SECRET: { type: 'string', sensitive: true }
    };
    expect(getSensitiveKeys(schema)).toEqual(['API_KEY', 'SECRET']);
  });
});

describe('getEnvDefaults', () => {
  it('returns defaults for entries with defaults', () => {
    const schema: EnvSchema = {
      PORT: { type: 'number', default: 3000 },
      HOST: { type: 'string', default: 'localhost' },
      REQUIRED: { type: 'string', required: true }
    };
    expect(getEnvDefaults(schema)).toEqual({ PORT: 3000, HOST: 'localhost' });
  });
});

describe('getEnvDocumentation', () => {
  it('generates documentation for schema', () => {
    const schema: EnvSchema = {
      PORT: { type: 'number', default: 3000, description: 'Server port' },
      NODE_ENV: { type: 'enum', values: ['dev', 'prod'], required: true }
    };
    const docs = getEnvDocumentation(schema);
    expect(docs).toHaveLength(2);
    expect(docs[0]).toContain('PORT');
    expect(docs[0]).toContain('number');
    expect(docs[0]).toContain('3000');
    expect(docs[0]).toContain('Server port');
    expect(docs[1]).toContain('dev|prod');
  });
});

// ===== SCHEMA MANIPULATION =====

describe('mergeSchemas', () => {
  it('merges multiple schemas', () => {
    const a: EnvSchema = { A: { type: 'string' } };
    const b: EnvSchema = { B: { type: 'number' } };
    const merged = mergeSchemas(a, b);
    expect(Object.keys(merged)).toEqual(['A', 'B']);
  });

  it('later schemas override earlier ones', () => {
    const a: EnvSchema = { KEY: { type: 'string' } };
    const b: EnvSchema = { KEY: { type: 'number' } };
    const merged = mergeSchemas(a, b);
    expect(merged.KEY.type).toBe('number');
  });
});

describe('extendSchema', () => {
  it('extends a base schema', () => {
    const base: EnvSchema = { A: { type: 'string' } };
    const ext: EnvSchema = { B: { type: 'number' } };
    const result = extendSchema(base, ext);
    expect(Object.keys(result)).toEqual(['A', 'B']);
  });
});

describe('pickSchema', () => {
  it('picks specified keys', () => {
    const schema: EnvSchema = {
      A: { type: 'string' },
      B: { type: 'number' },
      C: { type: 'boolean' }
    };
    const picked = pickSchema(schema, ['A', 'C']);
    expect(Object.keys(picked)).toEqual(['A', 'C']);
  });

  it('ignores non-existent keys', () => {
    const schema: EnvSchema = { A: { type: 'string' } };
    const picked = pickSchema(schema, ['A', 'Z']);
    expect(Object.keys(picked)).toEqual(['A']);
  });
});

describe('omitSchema', () => {
  it('omits specified keys', () => {
    const schema: EnvSchema = {
      A: { type: 'string' },
      B: { type: 'number' },
      C: { type: 'boolean' }
    };
    const omitted = omitSchema(schema, ['B']);
    expect(Object.keys(omitted)).toEqual(['A', 'C']);
  });
});

describe('partialSchema', () => {
  it('makes all fields optional', () => {
    const schema: EnvSchema = {
      A: { type: 'string', required: true },
      B: { type: 'number', required: true }
    };
    const partial = partialSchema(schema);
    expect(getRequiredKeys(partial)).toEqual([]);
  });
});

describe('requiredSchema', () => {
  it('makes all fields required', () => {
    const schema: EnvSchema = {
      A: { type: 'string' },
      B: { type: 'number' }
    };
    const req = requiredSchema(schema);
    expect(getRequiredKeys(req)).toEqual(['A', 'B']);
  });
});

// ===== ENV MANIPULATION =====

describe('maskEnv', () => {
  it('masks specified sensitive keys', () => {
    const env = { API_KEY: 'secret123', PORT: 3000 };
    const masked = maskEnv(env, ['API_KEY']);
    expect(masked.API_KEY).toBe('se****23');
    expect(masked.PORT).toBe(3000);
  });

  it('masks short values fully', () => {
    const env = { KEY: 'abc' };
    const masked = maskEnv(env, ['KEY']);
    expect(masked.KEY).toBe('****');
  });
});

describe('redactEnv', () => {
  it('redacts specified keys', () => {
    const env = { API_KEY: 'secret', PORT: 3000, HOST: 'localhost' };
    const redacted = redactEnv(env, ['API_KEY', 'HOST']);
    expect(redacted.API_KEY).toBe('[REDACTED]');
    expect(redacted.PORT).toBe(3000);
    expect(redacted.HOST).toBe('[REDACTED]');
  });
});

describe('sanitizeEnv', () => {
  it('removes undefined and null values', () => {
    const env = { A: 'hello', B: undefined, C: null, D: 42 };
    const sanitized = sanitizeEnv(env);
    expect(Object.keys(sanitized)).toEqual(['A', 'D']);
  });
});

// ===== PARSE ENV FILE =====

describe('parseEnvFile', () => {
  it('parses basic key=value pairs', () => {
    const result = parseEnvFile('KEY=value\nFOO=bar');
    expect(result).toEqual({ KEY: 'value', FOO: 'bar' });
  });

  it('ignores comments and empty lines', () => {
    const content = '# comment\n\nKEY=value\n  # another comment\nFOO=bar';
    const result = parseEnvFile(content);
    expect(result).toEqual({ KEY: 'value', FOO: 'bar' });
  });

  it('removes surrounding quotes', () => {
    const result = parseEnvFile('KEY="value with spaces"\nFOO=\'single quotes\'');
    expect(result.KEY).toBe('value with spaces');
    expect(result.FOO).toBe('single quotes');
  });

  it('removes inline comments from unquoted values', () => {
    const result = parseEnvFile('KEY=value # this is a comment');
    expect(result.KEY).toBe('value');
  });

  it('preserves equals signs in values', () => {
    const result = parseEnvFile('KEY=val=ue');
    expect(result.KEY).toBe('val=ue');
  });

  it('skips lines without equals', () => {
    const result = parseEnvFile('KEY=value\nINVALID\nFOO=bar');
    expect(result).toEqual({ KEY: 'value', FOO: 'bar' });
  });

  it('handles complex .env file', () => {
    const content = `
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=mydb

# Auth
API_KEY="sk-abc123def456"
SECRET_KEY='super-secret-key'

# App
NODE_ENV=production
DEBUG=false
`;
    const result = parseEnvFile(content);
    expect(result.DB_HOST).toBe('localhost');
    expect(result.DB_PORT).toBe('5432');
    expect(result.API_KEY).toBe('sk-abc123def456');
    expect(result.SECRET_KEY).toBe('super-secret-key');
    expect(result.NODE_ENV).toBe('production');
    expect(result.DEBUG).toBe('false');
  });
});

// ===== ERROR FORMATTING =====

describe('formatErrors', () => {
  it('formats errors', () => {
    const errors = [
      { key: 'KEY', message: 'is required', type: 'missing' as const },
      { key: 'PORT', message: 'invalid number', type: 'invalid' as const, value: 'abc' }
    ];
    const formatted = formatErrors(errors);
    expect(formatted).toContain('[missing] KEY');
    expect(formatted).toContain('[invalid] PORT');
  });
});

describe('createErrorReport', () => {
  it('returns valid message for valid result', () => {
    const report = createErrorReport({ valid: true, env: {}, errors: [] });
    expect(report).toBe('Environment is valid.');
  });

  it('creates detailed report for invalid result', () => {
    const result = {
      valid: false,
      env: {},
      errors: [
        { key: 'KEY', message: 'is required', type: 'missing' as const },
        { key: 'PORT', message: 'invalid', type: 'invalid' as const, value: 'abc' }
      ]
    };
    const report = createErrorReport(result);
    expect(report).toContain('MISSING');
    expect(report).toContain('INVALID');
    expect(report).toContain('abc');
  });
});

// ===== DIFF =====

describe('diffEnv', () => {
  const schema: EnvSchema = {
    REQUIRED: { type: 'string', required: true },
    OPTIONAL: { type: 'number' }
  };

  it('identifies missing keys', () => {
    const diff = diffEnv(schema, {});
    expect(diff.missing).toContain('REQUIRED');
    expect(diff.missing).toContain('OPTIONAL');
  });

  it('identifies extra keys', () => {
    const diff = diffEnv(schema, {
      REQUIRED: 'val',
      EXTRA: 'surprise'
    });
    expect(diff.extra).toContain('EXTRA');
  });

  it('identifies valid keys', () => {
    const diff = diffEnv(schema, {
      REQUIRED: 'val',
      OPTIONAL: '42'
    });
    expect(diff.valid).toContain('REQUIRED');
    expect(diff.valid).toContain('OPTIONAL');
  });
});

// ===== STRICT VALIDATION =====

describe('validateEnvStrict', () => {
  const schema: EnvSchema = {
    KEY: { type: 'string', required: true }
  };

  it('passes when no extra keys', () => {
    const result = validateEnvStrict(schema, { KEY: 'val' });
    expect(result.valid).toBe(true);
    expect(result.extraKeys).toEqual([]);
  });

  it('fails when extra keys present', () => {
    const result = validateEnvStrict(schema, { KEY: 'val', EXTRA: 'surprise' });
    expect(result.valid).toBe(false);
    expect(result.extraKeys).toContain('EXTRA');
  });

  it('fails on both validation errors and extra keys', () => {
    const result = validateEnvStrict(schema, { EXTRA: 'surprise' });
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.extraKeys).toContain('EXTRA');
  });
});

// ===== INTEGRATION =====

describe('integration: full workflow', () => {
  it('validates a realistic app config', () => {
    const schema: EnvSchema = {
      NODE_ENV: {
        type: 'enum',
        values: ['development', 'production', 'test'],
        required: true,
        description: 'Application environment'
      },
      PORT: {
        type: 'port',
        default: 3000,
        description: 'Server port'
      },
      DATABASE_URL: {
        type: 'url',
        required: true,
        sensitive: true
      },
      DEBUG: {
        type: 'boolean',
        default: false
      },
      MAX_CONNECTIONS: {
        type: 'number',
        min: 1,
        max: 100,
        default: 10
      }
    };

    const envFile = parseEnvFile(`
# App config
NODE_ENV=production
PORT=8080
DATABASE_URL=postgres://user:pass@localhost:5432/mydb
DEBUG=true
MAX_CONNECTIONS=50
`);

    const result = validateEnv(schema, envFile);
    expect(result.valid).toBe(true);
    expect(result.env.NODE_ENV).toBe('production');
    expect(result.env.PORT).toBe(8080);
    expect(result.env.DATABASE_URL).toBe('postgres://user:pass@localhost:5432/mydb');
    expect(result.env.DEBUG).toBe(true);
    expect(result.env.MAX_CONNECTIONS).toBe(50);

    const masked = maskEnv(result.env, getSensitiveKeys(schema));
    expect(masked.DATABASE_URL).toContain('****');
    expect(masked.PORT).toBe(8080);
  });

  it('reports all issues in a failing config', () => {
    const schema: EnvSchema = {
      DATABASE_URL: { type: 'url', required: true },
      PORT: { type: 'number', min: 1, max: 65535 },
      NODE_ENV: { type: 'enum', values: ['dev', 'prod'], required: true }
    };

    const result = validateEnv(schema, {
      PORT: 'abc',
      NODE_ENV: 'staging'
    });

    expect(result.valid).toBe(false);
    expect(result.errors).toHaveLength(3);

    const errorKeys = result.errors.map(e => e.key);
    expect(errorKeys).toContain('DATABASE_URL');
    expect(errorKeys).toContain('PORT');
    expect(errorKeys).toContain('NODE_ENV');
  });
});
