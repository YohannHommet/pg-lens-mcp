/**
 * Tool: explain_analyze
 * Execute a query and get actual execution statistics
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { executeReadOnly } from "../db/pool.js";
import type { Queryable } from "../db/pool.js";
import { formatSuccess, formatError } from "../utils/response.js";

export function registerExplainAnalyzeTool(server: McpServer, db?: Queryable): void {
    server.tool(
        "explain_analyze",
        "Execute a query with EXPLAIN ANALYZE to get actual timing and row statistics. ⚠️ WARNING: This actually executes the query, so it may be slow on large tables.",
        {
            query: z.string().describe("SQL query to analyze"),
            format: z
                .enum(["text", "json"])
                .optional()
                .default("json")
                .describe("Output format for the analysis"),
            buffers: z
                .boolean()
                .optional()
                .default(false)
                .describe("Include buffer usage statistics"),
            timing: z
                .boolean()
                .optional()
                .default(true)
                .describe("Include timing information"),
            verbose: z
                .boolean()
                .optional()
                .default(false)
                .describe("Include verbose details"),
        },
        async ({ query, format, buffers, timing, verbose }) => {
            try {
                const options: string[] = [
                    "ANALYZE",
                    `FORMAT ${format?.toUpperCase() || "JSON"}`,
                ];

                if (buffers) options.push("BUFFERS");
                if (!timing) options.push("TIMING OFF");
                if (verbose) options.push("VERBOSE");

                const explainQuery = `EXPLAIN (${options.join(", ")}) ${query}`;

                // Execute in READ ONLY transaction - query runs but can't modify data
                const result = await executeReadOnly(explainQuery, [], db);

                // For JSON format, parse and format nicely
                if (format === "json" && result.rows.length > 0) {
                    const row = result.rows[0] as Record<string, unknown>;
                    return formatSuccess(row["QUERY PLAN"]);
                }

                // For text, return as-is
                const analysis = result.rows.map((row) => (row as Record<string, unknown>)["QUERY PLAN"]).join("\n");
                return formatSuccess(analysis);
            } catch (error) {
                return formatError(error);
            }
        }
    );
}
