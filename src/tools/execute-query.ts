/**
 * Tool: execute_query
 * Execute a read-only SQL query with database-enforced READ ONLY transaction
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { executeReadOnly } from "../db/pool.js";
import type { Queryable } from "../db/pool.js";
import { formatError, formatQueryResult } from "../utils/response.js";

export function registerExecuteQueryTool(server: McpServer, db?: Queryable): void {
    server.tool(
        "execute_query",
        "Execute a read-only SQL query. Query runs in a READ ONLY transaction for safety.",
        {
            query: z.string().describe("SQL query to execute"),
            params: z
                .array(z.union([z.string(), z.number(), z.boolean(), z.null()]))
                .optional()
                .describe("Query parameters for parameterized queries ($1, $2, etc.)"),
        },
        async ({ query, params }) => {
            const trimmedQuery = query.trim().toUpperCase();

            // Basic sanity check (still allow SELECT and WITH/CTE)
            if (
                !trimmedQuery.startsWith("SELECT") &&
                !trimmedQuery.startsWith("WITH") &&
                !trimmedQuery.startsWith("EXPLAIN")
            ) {
                return formatError(
                    "Only SELECT, WITH (CTE), and EXPLAIN queries are allowed"
                );
            }

            try {
                // Execute in READ ONLY transaction - PostgreSQL enforces no writes
                const result = await executeReadOnly(query, params || [], db);

                return formatQueryResult(result.rows as Record<string, unknown>[], {
                    rowCount: result.rowCount,
                });
            } catch (error) {
                return formatError(error);
            }
        }
    );
}
