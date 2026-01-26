# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.3-alpha] - 2026-01-26

### Added
- **Package Config**: Added `types`, `exports`, and `publishConfig` fields for better ESM and TypeScript support.
- **Funding**: Added GitHub Sponsors funding configuration.
- **Keywords**: Extended keywords for better npm discoverability (`llm`, `openai`, `schema-discovery`).
- **Build Script**: Added `prepublishOnly` to ensure build before publish.

### Changed
- **CI/CD**: Improved publish workflow to auto-detect prerelease versions from `package.json` (not just GitHub checkbox).
- **Package Size**: Reduced npm package from 46 files (83kB) to 34 files (55kB) by excluding test files.
- **Files Field**: Explicit file inclusion with glob patterns for cleaner packages.

### Fixed
- **npm Warnings**: Fixed repository URL format (`git+https://`).

## [0.1.2-alpha] - 2026-01-26

### Added
- **CI/CD**: Added comprehensive GitHub Actions workflow for automated testing, building, and publishing.
- **Documentation**: Added `docs/RELEASING.md` for versioning and publication guidelines.
- **Workflow**: Automated npm publication with Slsa provenance verification.

### Fixed
- **Metadata**: Corrected repository and homepage URLs in `package.json`.
- **Documentation**: Fixed header formatting in README.md.

### Changed
- **Architecture**: Refactored database access to use a `Queryable` interface, improving testability and code quality through dependency injection.
- **Cleanup**: Optimized `.npmignore` to reduce package size.

## [0.1.0-alpha] - 2026-01-25

### Added
- Initial release of pg-lens-mcp
- **8 database exploration tools**:
  - `list_schemas` - List all non-system schemas
  - `list_tables` - List tables in a schema
  - `search_column` - Find tables containing a column pattern
  - `get_table_info` - Get comprehensive table schema with columns, indexes, and relationships
  - `get_table_data` - Query table data with structured filters and pagination
  - `execute_query` - Execute custom read-only SQL queries
  - `explain_query` - Get query execution plans without running queries
  - `explain_analyze` - Profile actual query performance with timing
- **Security features**:
  - Database-enforced READ ONLY transactions (not keyword-based)
  - SQL injection protection via parameterized queries
  - Structured filters instead of raw WHERE clauses
  - 30-second query timeout to prevent hanging queries
- **Production-ready infrastructure**:
  - Configurable connection pooling with max connections, idle timeout, and connection timeout
  - Health check on startup with clear error messages
  - Graceful shutdown handlers for SIGINT/SIGTERM
- **Developer experience**:
  - Token-optimized markdown table output (~40-60% reduction)
  - Comprehensive documentation with examples
  - Support for npx, Docker, and direct Node.js usage
  - TypeScript with strict mode enabled
  - Modular architecture (13 focused files)

### Security
- All queries run in PostgreSQL's READ ONLY transaction mode
- Structured filters prevent SQL injection in WHERE clauses
- Input validation at multiple layers
- Connection timeouts prevent resource exhaustion

[0.1.3-alpha]: https://github.com/YohannHommet/pg-lens-mcp/compare/v0.1.2-alpha...v0.1.3-alpha
[0.1.2-alpha]: https://github.com/YohannHommet/pg-lens-mcp/compare/v0.1.0-alpha...v0.1.2-alpha
[0.1.0-alpha]: https://github.com/YohannHommet/pg-lens-mcp/releases/tag/v0.1.0-alpha
