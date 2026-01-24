/**
 * MCP response formatting utilities
 * 
 * Token-optimized responses using markdown tables instead of verbose JSON
 */

interface McpTextContent {
    type: "text";
    text: string;
}

interface McpResponse {
    [key: string]: unknown;
    content: McpTextContent[];
    isError?: boolean;
}

/**
 * Format database rows as a compact markdown table
 * Significantly reduces token usage compared to JSON
 */
export function formatTableAsMarkdown(rows: Record<string, unknown>[]): string {
    if (rows.length === 0) {
        return "_No results_";
    }

    const headers = Object.keys(rows[0]);
    const headerRow = `| ${headers.join(" | ")} |`;
    const separator = `| ${headers.map(() => "---").join(" | ")} |`;
    const dataRows = rows
        .map((row) => {
            const values = headers.map((h) => {
                const value = row[h];
                if (value === null || value === undefined) return "NULL";
                if (typeof value === "object") return JSON.stringify(value);
                return String(value);
            });
            return `| ${values.join(" | ")} |`;
        })
        .join("\n");

    return `${headerRow}\n${separator}\n${dataRows}`;
}

/**
 * Format metadata (table schema, etc.) as compact summary
 */
export function formatMeta(data: Record<string, unknown>): string {
    return Object.entries(data)
        .map(([key, value]) => `**${key}**: ${JSON.stringify(value, null, 2)}`)
        .join("\n");
}

/**
 * Format a successful response
 */
export function formatSuccess(
    data: unknown,
    options: { asTable?: boolean; asMeta?: boolean } = {}
): McpResponse {
    let text: string;

    if (options.asTable && Array.isArray(data)) {
        text = formatTableAsMarkdown(data as Record<string, unknown>[]);
    } else if (options.asMeta && typeof data === "object" && data !== null) {
        text = formatMeta(data as Record<string, unknown>);
    } else {
        text = JSON.stringify(data, null, 2);
    }

    return {
        content: [
            {
                type: "text",
                text,
            },
        ],
    };
}

/**
 * Format an error response
 */
export function formatError(error: unknown): McpResponse {
    const errorMessage = error instanceof Error ? error.message : String(error);

    return {
        content: [
            {
                type: "text",
                text: `❌ **Error**: ${errorMessage}`,
            },
        ],
        isError: true,
    };
}

/**
 * Format a response with row count metadata and table data
 */
export function formatQueryResult(
    rows: Record<string, unknown>[],
    metadata?: Record<string, unknown>
): McpResponse {
    const parts: string[] = [];

    if (metadata) {
        parts.push("### Query Result\n");
        Object.entries(metadata).forEach(([key, value]) => {
            parts.push(`- **${key}**: ${value}`);
        });
        parts.push("");
    }

    parts.push(formatTableAsMarkdown(rows));

    return {
        content: [
            {
                type: "text",
                text: parts.join("\n"),
            },
        ],
    };
}
