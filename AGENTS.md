# AGENTS.md

This document provides guidance for AI agents and developers working with the **Skattlåda** codebase.

## Project Overview

**Skattlåda** is a file-sharing server that prioritizes security, low friction, and minimal user effort. It enables users to securely share files using FIDO2/WebAuthn (passkeys) for authentication, eliminating the need for traditional passwords.

- **Runtime**: Node.js. See [`.nvmrc`](./.nvmrc) for the development version and [`package.json`](./package.json) for supported engines.
- **Language**: TypeScript
- **Framework**: Express.js v5
- **Authentication**: FIDO2/WebAuthn via `@simplewebauthn/server`
- **License**: MIT

## Project Map

- [`src/server.ts`](./src/server.ts) starts the HTTP or HTTPS server, [`src/app.ts`](./src/app.ts) configures Express, and [`src/website.ts`](./src/website.ts) wires up sessions, authentication, and routing.
- [`src/routes/`](./src/routes/) contains HTTP handlers, including WebAuthn and profile routes. [`src/services/`](./src/services/) contains business logic.
- [`src/data/`](./src/data/) contains storage providers. See [`src/types/data.ts`](./src/types/data.ts) for provider interfaces and [`src/types/entity.ts`](./src/types/entity.ts) for domain models.
- [`src/utils/auth/index.ts`](./src/utils/auth/index.ts) contains session and authorization helpers. [`src/utils/config.ts`](./src/utils/config.ts) loads application configuration.
- [`views/`](./views/) contains Handlebars templates and [`public/`](./public/) contains static assets.

## Architecture Patterns

### Provider Pattern

The codebase uses a provider pattern for pluggable implementations:

- **`IDataProvider`**: User, credential, invite, and share persistence
- **`IFileProvider`**: File access and streaming
- **`IMetadataProvider`**: FIDO authenticator metadata

Implementations can be swapped via environment variables without code changes.

### Separation of Concerns

- **Routes**: HTTP endpoint handlers (thin, delegate to services)
- **Services**: Business logic
- **Data layer**: Abstracted persistence
- **Utils**: Reusable functions

## Development Commands

```bash
# Install dependencies
npm ci

# Run development server (HTTPS with self-signed cert)
npm run dev

# Build TypeScript
npm run build

# Format code
npm run format

# Check formatting
npm run format:check
```

## Testing

The project uses [TAP](https://node-tap.org/) (Test Anything Protocol) for testing. Tap loads the test environment from `.taprc`. Run `npm test` for both suites. Use local providers and fixtures for development and tests.

```bash
# Run all unit tests
npm run test:unit

# Run specific unit test
npm run test:unit ./src/app.test.ts

# Run all integration tests
npm run test:integration-all

# Run specific integration test
npm run test:integration-single ./src/integration-tests/simple-registration-and-signin.ts
```

### Test File Conventions

- Unit tests: `*.test.ts` colocated with source files
- Integration tests: `src/integration-tests/`
- Test utilities: `src/utils/testing/`

## Coding Conventions

### Naming

- **Functions/variables**: camelCase
- **Classes/types**: PascalCase
- **Interfaces**: Prefixed with `I` (e.g., `IDataProvider`)
- **Test files**: `*.test.ts` suffix

### Code Style

- Async/await for asynchronous operations
- Dependency injection via function parameters
- Prettier for formatting (trailing commas enabled)
- Use the checked-in Prettier configuration

### Error Handling

- Custom error classes in `src/utils/error.ts` with HTTP status codes
- Global error handler middleware in `src/error-handler.ts`

## Environment Configuration

Use the [README's local setup](./README.md#local-development) for sample configuration and [CONFIG.md](./CONFIG.md) for the full environment reference.

## Pull Requests and Releases

- Use feature branches and Conventional Commit titles. Keep upgrades with breaking changes in focused PRs and commit `package-lock.json` with dependency changes.
- Before opening a PR, run `npm run build`, `npm run format:check`, and `npm test`. The Build workflow runs these checks on pushes.
- Pushes to `main` can trigger a version bump and tag. Tags trigger the Docker Hub build and Portainer update. See the [Release](./.github/workflows/release.yml) and [Deploy](./.github/workflows/deploy.yml) for the current triggers and configuration.
- Obtain explicit approval before merging or manually dispatching Release or Deploy.

## Common Tasks

### Adding a New Route

1. Create route handler in `src/routes/`
2. Register route in `src/routes/index.ts`
3. Add corresponding Handlebars template in `views/`
4. Write tests in `*.test.ts` file

### Adding a New Data Provider

1. Implement `IDataProvider` interface from `src/types/data.ts`
2. Add provider in `src/data/data-providers/`
3. Register in `src/data/index.ts` factory
4. Document configuration in `CONFIG.md`

### Adding a New File Provider

1. Implement `IFileProvider` interface from `src/types/data.ts`
2. Add provider in `src/data/file-providers/`
3. Register in `src/data/index.ts` factory
4. Document configuration in `CONFIG.md`

## Security Considerations

- FIDO2/WebAuthn for phishing-resistant authentication
- CSRF protection via `csrf-csrf` package
- Helmet.js for security headers
- Signed cookie-based sessions
- Input validation at route boundaries

## Dependencies

Key runtime dependencies:

- `express` v5 - Web framework
- `@simplewebauthn/server` - FIDO2/WebAuthn
- `express-handlebars` - Templating
- `helmet` - Security headers
- `pino` - Logging
- `@googleapis/drive`, `@googleapis/sheets` - Google integrations

## Troubleshooting

### Schema Issues

Use `npm run schema:apply:dry-run` to inspect pending changes. Schema drop deletes data. Confirm the target is a disposable development spreadsheet and get approval before dropping its schema.

### Local HTTPS Issues

Follow the [README's certificate setup](./README.md#self-signed-tls-certificate) and [DNS setup](./README.md#dns) for `skattlada.dev`.
