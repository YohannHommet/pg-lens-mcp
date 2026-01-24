/**
 * MCP Server setup and tool registration
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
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
export function createServer(): McpServer {
    const server = new McpServer({
        name: "postgres-server",
        version: "1.0.0",
    });

    // Register all tools
    registerListSchemasTool(server);
    registerListTablesTool(server);
    registerSearchColumnTool(server);
    registerGetTableInfoTool(server);
    registerGetTableDataTool(server);
    registerExecuteQueryTool(server);
    registerExplainQueryTool(server);
    registerExplainAnalyzeTool(server);

    return server;
}
