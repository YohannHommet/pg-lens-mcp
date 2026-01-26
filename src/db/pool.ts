/**
 * PostgreSQL connection pool management with health checks
 */

import pg from "pg";
import { config } from "../config.js";

const { Pool } = pg;

/**
 * Create and configure the PostgreSQL connection pool
 */
export const pool = new Pool({
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.user,
    password: config.password,
    max: config.maxConnections,
    idleTimeoutMillis: config.idleTimeoutMs,
    connectionTimeoutMillis: config.connectionTimeoutMs,
});

/**
 * Interface for database query capabilities
 * Allows mocking the pool handling
 */
export interface Queryable {
    query(text: string, params?: unknown[]): Promise<pg.QueryResult>;
    connect(): Promise<pg.PoolClient>;
}

/**
 * Interface for the pool client
 */
export interface PoolClient extends Queryable {
    release(): void;
    query(text: string, params?: unknown[]): Promise<pg.QueryResult>;
}

/**
 * Verify database connection is working
 * @throws Error if connection fails
 */
export async function healthCheck(): Promise<void> {
    const client = await pool.connect();
    try {
        await client.query("SELECT 1");
        console.error("✓ Database connection verified");
    } catch (error) {
        console.error("✗ Database connection failed:", error);
        throw new Error(
            `Failed to connect to PostgreSQL at ${config.host}:${config.port}/${config.database}`
        );
    } finally {
        client.release();
    }
}

/**
 * Gracefully shutdown the connection pool
 */
export async function shutdown(): Promise<void> {
    await pool.end();
    console.error("✓ Database connection pool closed");
}

/**
 * Execute a query in a READ ONLY transaction
 * This provides database-enforced read-only guarantee
 */
export async function executeReadOnly<T extends pg.QueryResultRow = pg.QueryResultRow>(
    query: string,
    params: unknown[] = [],
    db: Queryable = pool
): Promise<pg.QueryResult<T>> {
    const client = await db.connect();
    try {
        // Set query timeout to prevent long-running queries
        await client.query("SET statement_timeout = 30000"); // 30 seconds
        await client.query("BEGIN TRANSACTION READ ONLY");
        const result = await client.query<T>(query, params);
        await client.query("COMMIT");
        return result;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        // Only release if it's a PoolClient (Queryable doesn't strictly have release, but PoolClient does)
        if ('release' in client && typeof (client as unknown as PoolClient).release === 'function') {
            (client as unknown as PoolClient).release();
        }
    }
}
