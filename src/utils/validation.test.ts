/**
 * Tests for validation utilities
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
    IDENTIFIER_REGEX,
    validateTableExists,
    validateSchemaExists,
    validateColumns
} from './validation.js';
import { Queryable } from '../db/pool.js';

// Mock the pool
const mockQuery = vi.fn();
const mockPool: Queryable = {
    query: mockQuery,
    connect: vi.fn(),
};

describe('IDENTIFIER_REGEX', () => {
    it('should match valid identifiers starting with letter', () => {
        expect(IDENTIFIER_REGEX.test('users')).toBe(true);
        expect(IDENTIFIER_REGEX.test('User')).toBe(true);
        expect(IDENTIFIER_REGEX.test('my_table')).toBe(true);
    });

    it('should match valid identifiers starting with underscore', () => {
        expect(IDENTIFIER_REGEX.test('_private')).toBe(true);
        expect(IDENTIFIER_REGEX.test('_123')).toBe(true);
    });

    it('should match identifiers with numbers', () => {
        expect(IDENTIFIER_REGEX.test('table1')).toBe(true);
        expect(IDENTIFIER_REGEX.test('user_2024')).toBe(true);
    });

    it('should reject identifiers starting with number', () => {
        expect(IDENTIFIER_REGEX.test('123table')).toBe(false);
        expect(IDENTIFIER_REGEX.test('1st')).toBe(false);
    });

    it('should reject identifiers with special characters', () => {
        expect(IDENTIFIER_REGEX.test('table-name')).toBe(false);
        expect(IDENTIFIER_REGEX.test('table.name')).toBe(false);
        expect(IDENTIFIER_REGEX.test('table name')).toBe(false);
    });

    it('should reject empty string', () => {
        expect(IDENTIFIER_REGEX.test('')).toBe(false);
    });
});

describe('validateTableExists', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should return true when table exists', async () => {
        mockQuery.mockResolvedValue({ rowCount: 1, rows: [{ '?column?': 1 }] });

        const result = await validateTableExists(mockPool, 'public', 'users');

        expect(result).toBe(true);
        expect(mockQuery).toHaveBeenCalledWith(
            expect.stringContaining('information_schema.tables'),
            ['public', 'users']
        );
    });

    it('should return false when table does not exist', async () => {
        mockQuery.mockResolvedValue({ rowCount: 0, rows: [] });

        const result = await validateTableExists(mockPool, 'public', 'nonexistent');

        expect(result).toBe(false);
    });

    it('should return false when rowCount is null', async () => {
        mockQuery.mockResolvedValue({ rowCount: null, rows: [] });

        const result = await validateTableExists(mockPool, 'public', 'test');

        expect(result).toBe(false);
    });
});

describe('validateSchemaExists', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should return true when schema exists', async () => {
        mockQuery.mockResolvedValue({ rowCount: 1, rows: [{ '?column?': 1 }] });

        const result = await validateSchemaExists(mockPool, 'public');

        expect(result).toBe(true);
        expect(mockQuery).toHaveBeenCalledWith(
            expect.stringContaining('information_schema.schemata'),
            ['public']
        );
    });

    it('should return false when schema does not exist', async () => {
        mockQuery.mockResolvedValue({ rowCount: 0, rows: [] });

        const result = await validateSchemaExists(mockPool, 'nonexistent');

        expect(result).toBe(false);
    });

    it('should return false when rowCount is null', async () => {
        mockQuery.mockResolvedValue({ rowCount: null, rows: [] });

        const result = await validateSchemaExists(mockPool, 'test');

        expect(result).toBe(false);
    });
});

describe('validateColumns', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should return valid true when all columns exist', async () => {
        mockQuery.mockResolvedValue({
            rows: [
                { column_name: 'id' },
                { column_name: 'name' },
                { column_name: 'email' },
            ],
        });

        const result = await validateColumns(mockPool, 'public', 'users', ['id', 'name']);

        expect(result.valid).toBe(true);
        expect(result.invalidColumns).toEqual([]);
    });

    it('should return invalid columns when some do not exist', async () => {
        mockQuery.mockResolvedValue({
            rows: [
                { column_name: 'id' },
                { column_name: 'name' },
            ],
        });

        const result = await validateColumns(mockPool, 'public', 'users', ['id', 'email', 'phone']);

        expect(result.valid).toBe(false);
        expect(result.invalidColumns).toEqual(['email', 'phone']);
    });

    it('should return all columns as invalid when table has no columns', async () => {
        mockQuery.mockResolvedValue({ rows: [] });

        const result = await validateColumns(mockPool, 'public', 'empty', ['id', 'name']);

        expect(result.valid).toBe(false);
        expect(result.invalidColumns).toEqual(['id', 'name']);
    });

    it('should return valid true for empty columns array', async () => {
        mockQuery.mockResolvedValue({ rows: [{ column_name: 'id' }] });

        const result = await validateColumns(mockPool, 'public', 'users', []);

        expect(result.valid).toBe(true);
        expect(result.invalidColumns).toEqual([]);
    });
});
