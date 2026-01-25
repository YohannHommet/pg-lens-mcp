/**
 * Tests for query builder utilities
 */

import { describe, it, expect } from 'vitest';
import { buildSelectQuery, buildCountQuery, type Filter } from '../db/queries.js';

describe('buildSelectQuery', () => {
    it('should build a basic select query without filters', () => {
        const result = buildSelectQuery({
            schema: 'public',
            table: 'users',
            limit: 10,
            offset: 0,
        });

        expect(result.query).toContain('SELECT *');
        expect(result.query).toContain('"public"."users"');
        expect(result.query).toContain('LIMIT $1');
        expect(result.query).toContain('OFFSET $2');
        expect(result.params).toEqual([10, 0]);
    });

    it('should build a query with specific columns', () => {
        const result = buildSelectQuery({
            schema: 'public',
            table: 'users',
            columns: ['id', 'name', 'email'],
            limit: 10,
            offset: 0,
        });

        expect(result.query).toContain('"id", "name", "email"');
    });

    it('should build a query with equality filter', () => {
        const filters: Filter[] = [
            { column: 'status', operator: '=', value: 'active' },
        ];

        const result = buildSelectQuery({
            schema: 'public',
            table: 'users',
            filters,
            limit: 10,
            offset: 0,
        });

        expect(result.query).toContain('WHERE');
        expect(result.query).toContain('"status" = $1');
        expect(result.params[0]).toBe('active');
    });

    it('should build a query with multiple filters', () => {
        const filters: Filter[] = [
            { column: 'status', operator: '=', value: 'active' },
            { column: 'age', operator: '>=', value: 18 },
        ];

        const result = buildSelectQuery({
            schema: 'public',
            table: 'users',
            filters,
            limit: 10,
            offset: 0,
        });

        expect(result.query).toContain('"status" = $1');
        expect(result.query).toContain('"age" >= $2');
        expect(result.query).toContain('AND');
    });

    it('should build a query with LIKE operator', () => {
        const filters: Filter[] = [
            { column: 'email', operator: 'LIKE', value: '%@example.com' },
        ];

        const result = buildSelectQuery({
            schema: 'public',
            table: 'users',
            filters,
            limit: 10,
            offset: 0,
        });

        expect(result.query).toContain('"email" LIKE $1');
        expect(result.params[0]).toBe('%@example.com');
    });

    it('should build a query with IN operator', () => {
        const filters: Filter[] = [
            { column: 'status', operator: 'IN', value: ['active', 'pending'] },
        ];

        const result = buildSelectQuery({
            schema: 'public',
            table: 'users',
            filters,
            limit: 10,
            offset: 0,
        });

        expect(result.query).toContain('"status" IN ($1, $2)');
        expect(result.params).toContain('active');
        expect(result.params).toContain('pending');
    });

    it('should build a query with IS NULL operator', () => {
        const filters: Filter[] = [
            { column: 'deleted_at', operator: 'IS NULL' },
        ];

        const result = buildSelectQuery({
            schema: 'public',
            table: 'users',
            filters,
            limit: 10,
            offset: 0,
        });

        expect(result.query).toContain('"deleted_at" IS NULL');
    });

    it('should build a query with ORDER BY', () => {
        const result = buildSelectQuery({
            schema: 'public',
            table: 'users',
            orderBy: 'created_at',
            orderDirection: 'DESC',
            limit: 10,
            offset: 0,
        });

        expect(result.query).toContain('ORDER BY "created_at" DESC');
    });
});

describe('buildCountQuery', () => {
    it('should build a count query without filters', () => {
        const result = buildCountQuery('public', 'users');

        expect(result.query).toContain('SELECT COUNT(*)');
        expect(result.query).toContain('"public"."users"');
        expect(result.params).toEqual([]);
    });

    it('should build a count query with filters', () => {
        const filters: Filter[] = [
            { column: 'status', operator: '=', value: 'active' },
        ];

        const result = buildCountQuery('public', 'users', filters);

        expect(result.query).toContain('WHERE');
        expect(result.query).toContain('"status" = $1');
        expect(result.params).toContain('active');
    });
});
