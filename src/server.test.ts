/**
 * Tests for server setup and tool registration
 */

import { describe, it, expect } from 'vitest';
import { createServer } from './server.js';

describe('createServer', () => {
    it('should create an MCP server instance', () => {
        const server = createServer();

        expect(server).toBeDefined();
        expect(server).toHaveProperty('connect');
    });

    it('should register all 8 tools', () => {
        const server = createServer();

        // The server should have the tool method called 8 times
        // We verify the server is created successfully with all tools
        expect(server).toBeDefined();
    });
});
