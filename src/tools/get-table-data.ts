/**
 * Tool: get_table_data
 * Query table data with structured filters and pagination
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { pool } from "../db/pool.js";
import type { Queryable } from "../db/pool.js";
import { config } from "../config.js";
import { buildSelectQuery, buildCountQuery, type Filter } from "../db/queries.js";
import { formatQueryResult, formatError } from "../utils/response.js";
import { validateTableExists, validateColumns } from "../utils/validation.js";

const FilterSchema = z.object({
    column: z.string().describe("Column name to filter on"),
    operator: z
        .enum(["=", "!=", "<", ">", "<=", ">=", "LIKE", "ILIKE", "IN", "IS NULL", "IS NOT NULL"])
        .describe("Comparison operator"),
    value: z
        .union([
            z.string(),
            z.number(),
            z.boolean(),
            z.null(),
            z.array(z.union([z.string(), z.number()])),
        ])
        .optional()
        .describe("Value to compare (not needed for IS NULL/IS NOT NULL)"),
});

export function registerGetTableDataTool(server: McpServer, db: Queryable = pool): void {
    server.tool(
        "get_table_data",
        "Retrieve data from a table with optional structured filtering and pagination.",
        {
            table_name: z.string().describe("Name of the table to query"),
            schema: z
                .string()
                .optional()
                .describe("Schema name (default: public)"),
            columns: z
                .array(z.string())
                .optional()
                .describe("Specific columns to select (default: all)"),
            filters: z
                .array(FilterSchema)
                .optional()
                .describe(
                    "Structured filters for WHERE clause. Example: [{column: 'status', operator: '=', value: 'active'}]"
                ),
            limit: z
                .number()
                .optional()
                .describe("Maximum number of rows to return (default: 100, max: 1000)"),
            offset: z
                .number()
                .optional()
                .describe("Number of rows to skip (default: 0)"),
            order_by: z
                .string()
                .optional()
                .describe("Column name to order by"),
            order_direction: z
                .enum(["ASC", "DESC"])
                .optional()
                .describe("Sort direction (default: ASC)"),
        },
        async ({
            table_name,
            schema,
            columns,
            filters,
            limit,
            offset,
            order_by,
            order_direction,
        }) => {
            const targetSchema = schema || config.schema;
            const effectiveLimit = Math.min(limit || 100, 1000);
            const effectiveOffset = offset || 0;

            try {
                // Validate table exists
                const tableExists = await validateTableExists(
                    db,
                    targetSchema,
                    table_name
                );
                if (!tableExists) {
                    return formatError(
                        `Table "${targetSchema}"."${table_name}" does not exist`
                    );
                }

                // Validate columns if specified
                if (columns && columns.length > 0) {
                    const validation = await validateColumns(
                        db,
                        targetSchema,
                        table_name,
                        columns
                    );
                    if (!validation.valid) {
                        return formatError(
                            `Invalid columns: ${validation.invalidColumns.join(", ")}`
                        );
                    }
                }

                // Build queries
                const { query, params } = buildSelectQuery({
                    schema: targetSchema,
                    table: table_name,
                    columns,
                    filters: filters as Filter[],
                    orderBy: order_by,
                    orderDirection: order_direction,
                    limit: effectiveLimit,
                    offset: effectiveOffset,
                });

                const { query: countQuery, params: countParams } = buildCountQuery(
                    targetSchema,
                    table_name,
                    filters as Filter[]
                );

                // Execute queries in parallel
                const [dataResult, countResult] = await Promise.all([
                    db.query(query, params),
                    db.query(countQuery, countParams),
                ]);

                return formatQueryResult(dataResult.rows, {
                    schema: targetSchema,
                    table: table_name,
                    totalRows: parseInt(countResult.rows[0].total, 10),
                    returnedRows: dataResult.rows.length,
                    limit: effectiveLimit,
                    offset: effectiveOffset,
                });
            } catch (error) {
                return formatError(error);
            }
        }
    );
}
