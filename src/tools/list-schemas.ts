/**
 * Tool: list_schemas
 * List all non-system schemas in the database
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { pool } from "../db/pool.js";
import type { Queryable } from "../db/pool.js";
import { formatSuccess, formatError } from "../utils/response.js";

export function registerListSchemasTool(server: McpServer, db: Queryable = pool): void {
    server.tool(
        "list_schemas",
        "List all non-system schemas in the database.",
        {},
        async () => {
            const query = `
        SELECT 
          schema_name,
          schema_owner
        FROM information_schema.schemata
        WHERE schema_name NOT IN ('pg_catalog', 'information_schema', 'pg_toast')
        ORDER BY schema_name
      `;

            try {
                const result = await db.query(query);
                return formatSuccess(result.rows, { asTable: true });
            } catch (error) {
                return formatError(error);
            }
        }
    );
}
