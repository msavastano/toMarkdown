# API Conventions

- Use kebab-case for URL paths
- Use camelCase for JSON properties
- Always include pagination for list endpoints
- Return consistent shape: { data, error }
- Validate request bodies with a schema validator
- Never expose internal error details or stack traces to clients
