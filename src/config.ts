/**
 * Database configuration with environment variable validation
 */

export interface DatabaseConfig {
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
    schema: string;
    maxConnections: number;
    idleTimeoutMs: number;
    connectionTimeoutMs: number;
}

function getEnvVar(key: string, defaultValue?: string): string {
    const value = process.env[key];
    if (!value && defaultValue === undefined) {
        throw new Error(`Missing required environment variable: ${key}`);
    }
    return value || defaultValue!;
}

function getEnvInt(key: string, defaultValue: number): number {
    const value = process.env[key];
    if (!value) return defaultValue;
    const parsed = parseInt(value, 10);
    if (isNaN(parsed)) {
        throw new Error(`Invalid integer for ${key}: ${value}`);
    }
    return parsed;
}

/**
 * Load and validate database configuration from environment variables
 */
export function loadConfig(): DatabaseConfig {
    return {
        host: getEnvVar("DB_HOST", "localhost"),
        port: getEnvInt("DB_PORT", 5432),
        database: getEnvVar("DB_DATABASE", "postgres"),
        user: getEnvVar("DB_USERNAME", "postgres"),
        password: getEnvVar("DB_PASSWORD", "postgres"),
        schema: getEnvVar("DB_SCHEMA", "public"),
        // Production-ready pool settings
        maxConnections: getEnvInt("DB_MAX_CONNECTIONS", 10),
        idleTimeoutMs: getEnvInt("DB_IDLE_TIMEOUT_MS", 30000),
        connectionTimeoutMs: getEnvInt("DB_CONNECTION_TIMEOUT_MS", 5000),
    };
}

export const config = loadConfig();
