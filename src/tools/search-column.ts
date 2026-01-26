/**
 * Tool: search_column
 * Find tables containing a column name pattern
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { pool } from "../db/pool.js";
import type { Queryable } from "../db/pool.js";
import { formatSuccess, formatError } from "../utils/response.js";

export function registerSearchColumnTool(server: McpServer, db: Queryable = pool): void {
    server.tool(
        "search_column",
        "Find tables containing a column name pattern (case-insensitive search).",
        {
            column_pattern: z
                .string()
                .describe("Partial or full column name to search for"),
        },
        async ({ column_pattern }) => {
            const query = `
        SELECT 
          table_schema,
          table_name,
          column_name,
          data_type,
          is_nullable,
          column_default
        FROM information_schema.columns
        WHERE column_name ILIKE $1
        ORDER BY table_schema, table_name, column_name
      `;

            try {
                const result = await db.query(query, [`%${column_pattern}%`]);
                return formatSuccess(result.rows, { asTable: true });
            } catch (error) {
                return formatError(error);
            }
        }
    );
}
