/**
 * Tests for response formatting utilities
 */

import { describe, it, expect } from 'vitest';
import { formatQueryResult, formatError, formatTableAsMarkdown } from './response.js';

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
