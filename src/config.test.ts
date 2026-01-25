/**
 * Tests for configuration module
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('config', () => {
    const originalEnv = process.env;

    beforeEach(() => {
        vi.resetModules();
        process.env = { ...originalEnv };
    });

    afterEach(() => {
        process.env = originalEnv;
    });

    it('should use default values when env vars not set', async () => {
        // Clear all DB_ env vars
        delete process.env.DB_HOST;
        delete process.env.DB_PORT;
        delete process.env.DB_DATABASE;
        delete process.env.DB_USERNAME;
        delete process.env.DB_PASSWORD;
        delete process.env.DB_SCHEMA;

        const { config } = await import('./config.js');

        expect(config.host).toBe('localhost');
        expect(config.port).toBe(5432);
        expect(config.database).toBe('postgres');
        expect(config.user).toBe('postgres');
        expect(config.password).toBe('postgres');
        expect(config.schema).toBe('public');
    });

    it('should use environment variables when set', async () => {
        process.env.DB_HOST = 'custom-host';
        process.env.DB_PORT = '5433';
        process.env.DB_DATABASE = 'mydb';
        process.env.DB_USERNAME = 'myuser';
        process.env.DB_PASSWORD = 'mypass';
        process.env.DB_SCHEMA = 'custom';

        const { config } = await import('./config.js');

        expect(config.host).toBe('custom-host');
        expect(config.port).toBe(5433);
        expect(config.database).toBe('mydb');
        expect(config.user).toBe('myuser');
        expect(config.password).toBe('mypass');
        expect(config.schema).toBe('custom');
    });

    it('should have connection pool settings', async () => {
        const { config } = await import('./config.js');

        expect(config.maxConnections).toBeDefined();
        expect(config.idleTimeoutMs).toBeDefined();
        expect(config.connectionTimeoutMs).toBeDefined();
    });
});
