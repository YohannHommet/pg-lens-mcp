/**
 * Validation utilities for database identifiers and inputs
 */

import type { Queryable } from "../db/pool.js";

/**
 * Basic identifier validation for table/column names
 * Note: PostgreSQL allows quoted identifiers with special characters,
 * so we validate existence rather than format
 */
export const IDENTIFIER_REGEX = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

/**
 * Validate that a table exists in the specified schema
 */
export async function validateTableExists(
    pool: Queryable,
    schema: string,
    tableName: string
): Promise<boolean> {
    const result = await pool.query(
        `SELECT 1 FROM information_schema.tables 
     WHERE table_schema = $1 AND table_name = $2`,
        [schema, tableName]
    );
    return result.rowCount !== null && result.rowCount > 0;
}

/**
 * Validate that a schema exists
 */
export async function validateSchemaExists(
    pool: Queryable,
    schema: string
): Promise<boolean> {
    const result = await pool.query(
        `SELECT 1 FROM information_schema.schemata WHERE schema_name = $1`,
        [schema]
    );
    return result.rowCount !== null && result.rowCount > 0;
}

/**
 * Validate column names against a table
 */
export async function validateColumns(
    pool: Queryable,
    schema: string,
    tableName: string,
    columns: string[]
): Promise<{ valid: boolean; invalidColumns: string[] }> {
    const result = await pool.query(
        `SELECT column_name FROM information_schema.columns
     WHERE table_schema = $1 AND table_name = $2`,
        [schema, tableName]
    );

    const validColumns = new Set(
        result.rows.map((row) => row.column_name as string)
    );
    const invalidColumns = columns.filter((col) => !validColumns.has(col));

    return {
        valid: invalidColumns.length === 0,
        invalidColumns,
    };
}
