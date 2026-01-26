/**
 * Tool: explain_query
 * Get the execution plan for a query without executing it
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { executeReadOnly } from "../db/pool.js";
import type { Queryable } from "../db/pool.js";
import { formatSuccess, formatError } from "../utils/response.js";

export function registerExplainQueryTool(server: McpServer, db?: Queryable): void {
    server.tool(
        "explain_query",
        "Get the query execution plan (EXPLAIN) without actually running the query. Useful for understanding how PostgreSQL will execute a query.",
        {
            query: z.string().describe("SQL query to analyze"),
            format: z
                .enum(["text", "json", "yaml"])
                .optional()
                .default("json")
                .describe("Output format for the plan"),
            verbose: z
                .boolean()
                .optional()
                .default(false)
                .describe("Include verbose details in the plan"),
        },
        async ({ query, format, verbose }) => {
            try {
                const options: string[] = [`FORMAT ${format?.toUpperCase() || "JSON"}`];
                if (verbose) {
                    options.push("VERBOSE");
                }

                const explainQuery = `EXPLAIN (${options.join(", ")}) ${query}`;

                // Execute in READ ONLY transaction for safety
                const result = await executeReadOnly(explainQuery, [], db);

                // For JSON format, parse and format nicely
                if (format === "json" && result.rows.length > 0) {
                    const row = result.rows[0] as Record<string, unknown>;
                    return formatSuccess(row["QUERY PLAN"]);
                }

                // For text/yaml, return as-is
                const plan = result.rows.map((row) => (row as Record<string, unknown>)["QUERY PLAN"]).join("\n");
                return formatSuccess(plan);
            } catch (error) {
                return formatError(error);
            }
        }
    );
}
