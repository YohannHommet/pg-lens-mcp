/**
 * Tests for MCP tools using Dependency Injection
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerListSchemasTool } from './list-schemas.js';
import { registerListTablesTool } from './list-tables.js';
import { registerSearchColumnTool } from './search-column.js';
import { registerGetTableInfoTool } from './get-table-info.js';
import { registerGetTableDataTool } from './get-table-data.js';
import { registerExecuteQueryTool } from './execute-query.js';
import { registerExplainQueryTool } from './explain-query.js';
import { registerExplainAnalyzeTool } from './explain-analyze.js';
import type { Queryable } from '../db/pool.js';

// Mock McpServer
const mockTool = vi.fn();
const mockServer = {
    tool: mockTool,
} as unknown as McpServer;

// Mock Pool/Queryable
const mockQuery = vi.fn();
const mockClient = {
    query: mockQuery,
    release: vi.fn(),
};
const mockPool = {
    query: mockQuery,
    connect: vi.fn().mockResolvedValue(mockClient),
} as unknown as Queryable; // Changed 'as any' to 'as unknown as Queryable'

// Mock pg to prevent actual connection attempts
vi.mock('pg', () => ({
    default: {
        Pool: vi.fn(),
    },
}));

// Mock pool.js but keep actual executeReadOnly
vi.mock('../db/pool.js', async () => {
    const actual = await vi.importActual('../db/pool.js');
    return {
        ...actual,
        pool: {
            query: vi.fn(),
        },
    };
});

// Mock config
vi.mock('../config.js', () => ({
    config: {
        schema: 'public',
    },
}));

describe('Tools with Dependency Injection', async () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('list_schemas', () => {
        it('should register tool and query database', async () => {
            registerListSchemasTool(mockServer, mockPool);

            expect(mockTool).toHaveBeenCalledWith(
                'list_schemas',
                expect.any(String),
                expect.any(Object),
                expect.any(Function)
            );

            // Get the handler function
            const handler = mockTool.mock.calls.find(call => call[0] === 'list_schemas')![3];

            // Mock DB response
            const mockResult = { rows: [{ schema_name: 'public' }], rowCount: 1 };
            mockQuery.mockResolvedValue(mockResult);

            // Execute handler
            const result = await handler({});

            expect(mockQuery).toHaveBeenCalledWith(expect.stringContaining('SELECT'));
            expect(result.content[0].text).toContain('public');
        });
    });

    describe('list_tables', () => {
        it('should query tables in specific schema', async () => {
            registerListTablesTool(mockServer, mockPool);
            const handler = mockTool.mock.calls.find(call => call[0] === 'list_tables')![3];

            mockQuery.mockResolvedValue({ rows: [{ table_name: 'users' }], rowCount: 1 });

            const result = await handler({ schema: 'custom' });

            expect(mockQuery).toHaveBeenCalledWith(expect.anything(), ['custom']);
            expect(result.content[0].text).toContain('users');
        });
    });

    describe('search_column', () => {
        it('should search with ILIKE pattern', async () => {
            registerSearchColumnTool(mockServer, mockPool);
            const handler = mockTool.mock.calls.find(call => call[0] === 'search_column')![3];

            mockQuery.mockResolvedValue({ rows: [{ column_name: 'email' }], rowCount: 1 });

            const result = await handler({ column_pattern: 'mail' });

            expect(mockQuery).toHaveBeenCalledWith(expect.anything(), ['%mail%']);
            expect(result.content[0].text).toContain('email');
        });
    });

    describe('get_table_info', () => {
        it('should fetch columns, pk, fk, and indexes', async () => {
            registerGetTableInfoTool(mockServer, mockPool);
            const handler = mockTool.mock.calls.find(call => call[0] === 'get_table_info')![3];

            // Mock 4 sequential queries
            mockQuery
                .mockResolvedValueOnce({ rows: [{ column_name: 'id', data_type: 'integer' }], rowCount: 1 }) // Columns
                .mockResolvedValueOnce({ rows: [{ column_name: 'id' }], rowCount: 1 }) // PK
                .mockResolvedValueOnce({ rows: [], rowCount: 0 }) // FK
                .mockResolvedValueOnce({ rows: [], rowCount: 0 }); // Indexes

            const result = await handler({ table_name: 'users' });

            expect(mockQuery).toHaveBeenCalledTimes(4);
            // The tool transforms 'column_name' -> 'name' in output
            expect(result.content[0].text).toContain('"name": "id"');
            expect(result.content[0].text).toContain('"type": "integer"');
        });
    });

    describe('get_table_data', () => {
        it('should validate table existence before querying', async () => {
            registerGetTableDataTool(mockServer, mockPool);
            const handler = mockTool.mock.calls.find(call => call[0] === 'get_table_data')![3];

            // Mock table exists check returning false
            mockQuery.mockResolvedValueOnce({ rowCount: 0, rows: [] });

            const result = await handler({ table_name: 'missing' });

            expect(result.isError).toBe(true);
            expect(result.content[0].text).toContain('does not exist');
        });

        it('should validte columns if provided', async () => {
            registerGetTableDataTool(mockServer, mockPool);
            const handler = mockTool.mock.calls.find(call => call[0] === 'get_table_data')![3];

            // Table exists
            mockQuery.mockResolvedValueOnce({ rowCount: 1, rows: [{ '?column?': 1 }] });
            // Column validation returns valid columns
            mockQuery.mockResolvedValueOnce({ rows: [{ column_name: 'valid_col' }] });

            const result = await handler({ table_name: 'users', columns: ['invalid_col'] });

            expect(result.isError).toBe(true);
            expect(result.content[0].text).toContain('Invalid columns');
        });
    });

    describe('execute_query', () => {
        it('should validate query type', async () => {
            registerExecuteQueryTool(mockServer, mockPool);
            const handler = mockTool.mock.calls.find(call => call[0] === 'execute_query')![3];

            const result = await handler({ query: 'DELETE FROM users' });

            expect(result.isError).toBe(true);
            expect(result.content[0].text).toContain('Only SELECT');
        });

        it('should execute SELECT query', async () => {
            registerExecuteQueryTool(mockServer, mockPool);
            const handler = mockTool.mock.calls.find(call => call[0] === 'execute_query')![3];

            // Mock transaction flow
            mockQuery
                .mockResolvedValueOnce({}) // SET statement_timeout
                .mockResolvedValueOnce({}) // BEGIN
                .mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 }) // SELECT
                .mockResolvedValueOnce({}); // COMMIT

            const result = await handler({ query: 'SELECT * FROM users' });

            expect(mockQuery).toHaveBeenCalledTimes(4);
            expect(result.content[0].text).toContain('| 1 |');
        });

        it('should rollback on error', async () => {
            registerExecuteQueryTool(mockServer, mockPool);
            const handler = mockTool.mock.calls.find(call => call[0] === 'execute_query')![3];

            mockQuery
                .mockResolvedValueOnce({})
                .mockResolvedValueOnce({})
                .mockRejectedValueOnce(new Error('Query failed')); // SELECT

            const result = await handler({ query: 'SELECT * FROM users' });

            expect(mockQuery).toHaveBeenCalledWith('ROLLBACK');
            expect(result.isError).toBe(true);
        });
    });

    describe('explain_query', () => {
        it('should run EXPLAIN command', async () => {
            registerExplainQueryTool(mockServer, mockPool);
            const handler = mockTool.mock.calls.find(call => call[0] === 'explain_query')![3];

            // Mock transaction + explain
            mockQuery
                .mockResolvedValueOnce({})
                .mockResolvedValueOnce({})
                .mockResolvedValueOnce({ rows: [{ 'QUERY PLAN': { Plan: {} } }], rowCount: 1 })
                .mockResolvedValueOnce({});

            const result = await handler({ query: 'SELECT 1' });

            expect(mockQuery).toHaveBeenCalledWith(expect.stringContaining('EXPLAIN (FORMAT JSON)'), []);
            expect(result.content[0].text).toBeDefined();
        });
    });

    describe('explain_analyze', () => {
        it('should run EXPLAIN ANALYZE command', async () => {
            registerExplainAnalyzeTool(mockServer, mockPool);
            const handler = mockTool.mock.calls.find(call => call[0] === 'explain_analyze')![3];

            mockQuery
                .mockResolvedValueOnce({})
                .mockResolvedValueOnce({})
                .mockResolvedValueOnce({ rows: [{ 'QUERY PLAN': { Plan: {} } }], rowCount: 1 })
                .mockResolvedValueOnce({});

            await handler({ query: 'SELECT 1' });

            expect(mockQuery).toHaveBeenCalledWith(expect.stringContaining('EXPLAIN (ANALYZE, FORMAT JSON'), []);
        });
        it('should handle pagination and sorting', async () => {
            registerGetTableDataTool(mockServer, mockPool);
            const handler = mockTool.mock.calls.find(call => call[0] === 'get_table_data')![3];

            // Exists check
            mockQuery.mockResolvedValueOnce({ rowCount: 1, rows: [{ '?column?': 1 }] });

            // Parallel queries: data + count
            mockQuery.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });
            mockQuery.mockResolvedValueOnce({ rows: [{ total: '10' }], rowCount: 1 });

            const result = await handler({
                table_name: 'users',
                limit: 5,
                offset: 10,
                order_by: 'created_at',
                order_direction: 'DESC'
            });

            // Verify query structure contains sorting/pagination
            const queryCalls = mockQuery.mock.calls.map(c => c[0]);
            const dataQuery = queryCalls.find(q => q.includes('ORDER BY'));

            expect(dataQuery).toBeDefined();
            expect(dataQuery).toContain('ORDER BY "created_at" DESC');
            expect(dataQuery).toContain('LIMIT $1 OFFSET $2');
            expect(result.content[0].text).toContain('**totalRows**: 10');
        });
    });
});
