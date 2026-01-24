/**
 * SQL query builders and filter-to-WHERE clause converters
 */

export interface Filter {
    column: string;
    operator:
    | "="
    | "!="
    | "<"
    | ">"
    | "<="
    | ">="
    | "LIKE"
    | "ILIKE"
    | "IN"
    | "IS NULL"
    | "IS NOT NULL";
    value?: string | number | boolean | null | (string | number)[];
}

/**
 * Convert structured filters to parameterized WHERE clause
 * Safe from SQL injection via parameterized queries
 */
export function buildWhereClause(
    filters: Filter[]
): { whereClause: string; params: unknown[] } {
    if (filters.length === 0) {
        return { whereClause: "", params: [] };
    }

    const params: unknown[] = [];
    const conditions: string[] = [];

    filters.forEach((filter) => {
        const columnName = `"${filter.column}"`;

        if (filter.operator === "IS NULL" || filter.operator === "IS NOT NULL") {
            conditions.push(`${columnName} ${filter.operator}`);
        } else if (filter.operator === "IN") {
            if (!Array.isArray(filter.value)) {
                throw new Error(`IN operator requires array value for column ${filter.column}`);
            }
            const placeholders = filter.value.map((val) => {
                params.push(val);
                return `$${params.length}`;
            });
            conditions.push(`${columnName} IN (${placeholders.join(", ")})`);
        } else {
            if (filter.value === undefined) {
                throw new Error(`Operator ${filter.operator} requires a value for column ${filter.column}`);
            }
            params.push(filter.value);
            conditions.push(`${columnName} ${filter.operator} $${params.length}`);
        }
    });

    return {
        whereClause: conditions.join(" AND "),
        params,
    };
}

/**
 * Build a paginated SELECT query with optional filters and ordering
 */
export function buildSelectQuery(options: {
    schema: string;
    table: string;
    columns?: string[];
    filters?: Filter[];
    orderBy?: string;
    orderDirection?: "ASC" | "DESC";
    limit: number;
    offset: number;
}): { query: string; params: unknown[] } {
    const {
        schema,
        table,
        columns = ["*"],
        filters = [],
        orderBy,
        orderDirection = "ASC",
        limit,
        offset,
    } = options;

    // Build column list
    const columnList =
        columns[0] === "*" ? "*" : columns.map((c) => `"${c}"`).join(", ");

    // Build WHERE clause
    const { whereClause, params } = buildWhereClause(filters);

    // Start building query
    let query = `SELECT ${columnList} FROM "${schema}"."${table}"`;

    // Add WHERE if filters exist
    if (whereClause) {
        query += ` WHERE ${whereClause}`;
    }

    // Add ORDER BY if specified
    if (orderBy) {
        query += ` ORDER BY "${orderBy}" ${orderDirection}`;
    }

    // Add pagination
    params.push(limit, offset);
    query += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;

    return { query, params };
}

/**
 * Build COUNT query with same filters
 */
export function buildCountQuery(
    schema: string,
    table: string,
    filters: Filter[] = []
): { query: string; params: unknown[] } {
    const { whereClause, params } = buildWhereClause(filters);

    let query = `SELECT COUNT(*) as total FROM "${schema}"."${table}"`;
    if (whereClause) {
        query += ` WHERE ${whereClause}`;
    }

    return { query, params };
}
