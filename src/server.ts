/**
 * MCP Server setup and tool registration
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Queryable } from "./db/pool.js";
import { pool } from "./db/pool.js";
import { registerListTablesTool } from "./tools/list-tables.js";
import { registerListSchemasTool } from "./tools/list-schemas.js";
import { registerSearchColumnTool } from "./tools/search-column.js";
import { registerGetTableInfoTool } from "./tools/get-table-info.js";
import { registerGetTableDataTool } from "./tools/get-table-data.js";
import { registerExecuteQueryTool } from "./tools/execute-query.js";
import { registerExplainQueryTool } from "./tools/explain-query.js";
import { registerExplainAnalyzeTool } from "./tools/explain-analyze.js";

/**
 * Create and configure the MCP server with all tools
 */
export function createServer(db: Queryable = pool): McpServer {
    const server = new McpServer({
        name: "postgres-server",
        version: "1.0.0",
    });

    // Register all tools
    registerListSchemasTool(server, db);
    registerListTablesTool(server, db);
    registerSearchColumnTool(server, db);
    registerGetTableInfoTool(server, db);
    registerGetTableDataTool(server, db);
    registerExecuteQueryTool(server, db);
    registerExplainQueryTool(server, db);
    registerExplainAnalyzeTool(server, db);

    return server;
}
