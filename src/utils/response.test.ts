/**
 * Tests for response formatting utilities
 */

import { describe, it, expect } from 'vitest';
import { formatQueryResult, formatError, formatTableAsMarkdown, formatMeta, formatSuccess } from './response.js';

describe('formatTableAsMarkdown', () => {
    it('should format an empty array', () => {
        const result = formatTableAsMarkdown([]);
        expect(result).toBe('_No results_');
    });

    it('should format a simple table', () => {
        const rows = [
            { id: 1, name: 'Alice' },
            { id: 2, name: 'Bob' },
        ];

        const result = formatTableAsMarkdown(rows);

        expect(result).toContain('| id | name |');
        expect(result).toContain('| --- | --- |');
        expect(result).toContain('| 1 | Alice |');
        expect(result).toContain('| 2 | Bob |');
    });

    it('should handle null and undefined values', () => {
        const rows = [
            { id: 1, name: null, email: undefined },
        ];

        const result = formatTableAsMarkdown(rows);

        expect(result).toContain('NULL');
    });

    it('should handle object values by stringifying', () => {
        const rows = [
            { id: 1, data: { nested: 'value' } },
        ];

        const result = formatTableAsMarkdown(rows);

        expect(result).toContain('{"nested":"value"}');
    });
});

describe('formatMeta', () => {
    it('should format metadata as key-value pairs', () => {
        const data = { schema: 'public', table: 'users' };

        const result = formatMeta(data);

        expect(result).toContain('**schema**: "public"');
        expect(result).toContain('**table**: "users"');
    });

    it('should handle complex values', () => {
        const data = { count: 100, columns: ['id', 'name'] };

        const result = formatMeta(data);

        expect(result).toContain('**count**: 100');
        expect(result).toContain('**columns**:');
    });
});

describe('formatSuccess', () => {
    it('should format data as JSON by default', () => {
        const data = { id: 1, name: 'Test' };

        const result = formatSuccess(data);

        expect(result.content[0].text).toContain('"id": 1');
        expect(result.content[0].text).toContain('"name": "Test"');
    });

    it('should format array as table when asTable is true', () => {
        const data = [{ id: 1, name: 'Alice' }];

        const result = formatSuccess(data, { asTable: true });

        expect(result.content[0].text).toContain('| id | name |');
    });

    it('should format object as meta when asMeta is true', () => {
        const data = { schema: 'public' };

        const result = formatSuccess(data, { asMeta: true });

        expect(result.content[0].text).toContain('**schema**: "public"');
    });

    it('should return JSON when asTable is true but data is not an array', () => {
        const data = { id: 1 };

        const result = formatSuccess(data, { asTable: true });

        expect(result.content[0].text).toContain('"id": 1');
    });
});

describe('formatQueryResult', () => {
    it('should return text content with markdown table', () => {
        const rows = [{ id: 1, name: 'Test' }];
        const result = formatQueryResult(rows);

        expect(result.content).toHaveLength(1);
        expect(result.content[0].type).toBe('text');
        expect(result.content[0].text).toContain('| id | name |');
    });

    it('should include metadata when provided', () => {
        const rows = [{ id: 1 }];
        const result = formatQueryResult(rows, {
            totalRows: 100,
            returnedRows: 1,
            limit: 10,
            offset: 0,
        });

        expect(result.content[0].text).toContain('100');
    });

    it('should format without metadata', () => {
        const rows = [{ id: 1 }];
        const result = formatQueryResult(rows);

        expect(result.content[0].text).not.toContain('Query Result');
    });
});

describe('formatError', () => {
    it('should format an Error object', () => {
        const error = new Error('Something went wrong');
        const result = formatError(error);

        expect(result.isError).toBe(true);
        expect(result.content[0].text).toContain('Something went wrong');
    });

    it('should format a string error', () => {
        const result = formatError('Custom error message');

        expect(result.isError).toBe(true);
        expect(result.content[0].text).toContain('Custom error message');
    });
});
