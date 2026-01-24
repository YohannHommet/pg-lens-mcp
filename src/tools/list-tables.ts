/**
 * Tool: list_tables
 * List all tables in a schema
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { config } from "../config.js";
import { formatSuccess, formatError } from "../utils/response.js";

export function registerListTablesTool(server: McpServer): void {
    server.tool(
        "list_tables",
        "List all tables in the database. Optionally filter by schema.",
        {
            schema: z
                .string()
                .optional()
                .describe("Schema name to filter tables (default: public)"),
        },
        async ({ schema }) => {
            const targetSchema = schema || config.schema;

            const query = `
        SELECT
          table_schema,
          table_name,
          table_type
        FROM information_schema.tables
        WHERE table_schema = $1
        ORDER BY table_name
      `;

            try {
                const result = await pool.query(query, [targetSchema]);
                return formatSuccess(result.rows, { asTable: true });
            } catch (error) {
                return formatError(error);
            }
        }
    );
}
