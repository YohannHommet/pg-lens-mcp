/**
 * Tool: get_table_info
 * Get detailed table schema including columns, constraints, and indexes
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { config } from "../config.js";
import { formatSuccess, formatError } from "../utils/response.js";

export function registerGetTableInfoTool(server: McpServer): void {
    server.tool(
        "get_table_info",
        "Get detailed information about a table including columns, data types, and constraints.",
        {
            table_name: z.string().describe("Name of the table to inspect"),
            schema: z
                .string()
                .optional()
                .describe("Schema name (default: public)"),
        },
        async ({ table_name, schema }) => {
            const targetSchema = schema || config.schema;

            // Get column information
            const columnsQuery = `
        SELECT
          c.column_name,
          c.data_type,
          c.character_maximum_length,
          c.numeric_precision,
          c.numeric_scale,
          c.is_nullable,
          c.column_default,
          c.udt_name
        FROM information_schema.columns c
        WHERE c.table_schema = $1
          AND c.table_name = $2
        ORDER BY c.ordinal_position
      `;

            // Get primary key information
            const pkQuery = `
        SELECT
          kcu.column_name
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        WHERE tc.table_schema = $1
          AND tc.table_name = $2
          AND tc.constraint_type = 'PRIMARY KEY'
      `;

            // Get foreign key information
            const fkQuery = `
        SELECT
          kcu.column_name,
          ccu.table_name AS foreign_table,
          ccu.column_name AS foreign_column
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage ccu
          ON ccu.constraint_name = tc.constraint_name
          AND ccu.table_schema = tc.table_schema
        WHERE tc.table_schema = $1
          AND tc.table_name = $2
          AND tc.constraint_type = 'FOREIGN KEY'
      `;

            // Get indexes
            const indexQuery = `
        SELECT
          i.relname AS index_name,
          a.attname AS column_name,
          ix.indisunique AS is_unique,
          ix.indisprimary AS is_primary
        FROM pg_class t
        JOIN pg_index ix ON t.oid = ix.indrelid
        JOIN pg_class i ON i.oid = ix.indexrelid
        JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(ix.indkey)
        JOIN pg_namespace n ON n.oid = t.relnamespace
        WHERE t.relname = $2
          AND n.nspname = $1
        ORDER BY i.relname, a.attnum
      `;

            try {
                const [columnsResult, pkResult, fkResult, indexResult] =
                    await Promise.all([
                        pool.query(columnsQuery, [targetSchema, table_name]),
                        pool.query(pkQuery, [targetSchema, table_name]),
                        pool.query(fkQuery, [targetSchema, table_name]),
                        pool.query(indexQuery, [targetSchema, table_name]),
                    ]);

                const primaryKeys = pkResult.rows.map((row) => row.column_name);
                const foreignKeys = fkResult.rows.reduce(
                    (acc, row) => {
                        acc[row.column_name] = {
                            references: `${row.foreign_table}.${row.foreign_column}`,
                        };
                        return acc;
                    },
                    {} as Record<string, { references: string }>
                );

                const columns = columnsResult.rows.map((row) => ({
                    name: row.column_name,
                    type: row.data_type,
                    udtName: row.udt_name,
                    maxLength: row.character_maximum_length,
                    precision: row.numeric_precision,
                    scale: row.numeric_scale,
                    nullable: row.is_nullable === "YES",
                    default: row.column_default,
                    isPrimaryKey: primaryKeys.includes(row.column_name),
                    foreignKey: foreignKeys[row.column_name] || null,
                }));

                // Group indexes
                const indexes = indexResult.rows.reduce(
                    (acc, row) => {
                        if (!acc[row.index_name]) {
                            acc[row.index_name] = {
                                name: row.index_name,
                                columns: [],
                                isUnique: row.is_unique,
                                isPrimary: row.is_primary,
                            };
                        }
                        acc[row.index_name].columns.push(row.column_name);
                        return acc;
                    },
                    {} as Record<
                        string,
                        {
                            name: string;
                            columns: string[];
                            isUnique: boolean;
                            isPrimary: boolean;
                        }
                    >
                );

                const tableInfo = {
                    schema: targetSchema,
                    table: table_name,
                    columns,
                    indexes: Object.values(indexes),
                };

                return formatSuccess(tableInfo);
            } catch (error) {
                return formatError(error);
            }
        }
    );
}
