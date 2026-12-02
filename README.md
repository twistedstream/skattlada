# Skattlåda: Secure, low-friction file sharing

![logo](./public/images/logo-lg.png)

**Skattlåda** (pronounced _skaht-loh-dah_) is a Swedish word often used by Scandinavian beekeepers to describe the compartment in a beehive that is used to collect honey. This section of a hive is also known as the "honey super". While a beehive retains some of its honey to feed the colony, most of it gets shared with all of us. Of course, to access this honey, you have to follow a strict protocol to avoid getting stung!

## Why another file sharing server?

Most file sharing is done within a closed system, where file access and identity are tightly coupled. This makes it difficult for someone to share a file with someone else outside of the system, without the recipient going through the hassle of setting up their own account. You can bypass some of the friction by supporting federation with well-known identity providers such as social login, but not everyone uses these.

**Skattlåda** makes this problem easier by allowing users to register and authenticate with [FIDO2](https://fidoalliance.org/fido2/). Registration takes a few seconds and authentication is even easier. FIDO2 is more secure than traditional credentials, like passwords, because it’s phishing-resistant. And, of course, there are no passwords to create, forget, or reset.

Skattlåda shares files from Google Drive. Its file provider interface also supports other storage systems and includes a local provider with sample files.

## Setup

The [Skattlåda Docker image](https://hub.docker.com/r/twistedstream/skattlada) serves HTTP on port 8000. Use a reverse proxy or other external TLS termination for HTTPS.

### Environment

Export the environment variables specified in [CONFIG](./CONFIG.md). For local development, you can use a `.env` file.

### Data provider

If you are deploying a [data provider](./CONFIG.md#data_provider_name) that requires its own setup (eg. `google-sheets`) before it can be used, you can run the following command to create the necessary schema:

```shell
npm run schema:apply
```

> This command reads configuration from the [environment](#environment)

You can also run this command in dry-run mode to see the changes that would be applied:

```shell
npm run schema:apply:dry-run
```

### Root invite

When you first start the server, watch the console output for an `INFO` event with the message `Root invite`, then copy the `url` value and paste it into a browser. Follow the prompts to enroll the first admin account. The admin user can then create shares which is how they can invite more users.

## Local Development

To run **Skattlåda** outside of Docker, you just need to install the version of Node.js specified in the [`.nvmrc`](./.nvmrc) file. The easiest way to do this is use the [nvm](https://github.com/nvm-sh/nvm) tool:

```shell
nvm install
nvm use
```

Install the dependencies from the lockfile:

```shell
npm ci
```

### Self-signed TLS certificate

When running in local development mode, the server uses HTTPS with a self-signed certificate for TLS communication. On macOS, generate and install the certificate using these commands:

```bash
PATH=/usr/bin:/bin ./cert/create-dev-cert.sh
./cert/install-dev-cert.sh
```

This creates `cert/dev.crt` and `cert/dev.key` and adds the certificate to the macOS trust store. On other platforms, create a certificate for `skattlada.dev` at those paths and trust it using your platform’s tools.

### DNS

Add the following line to the `/etc/hosts` file:

```text
127.0.0.1  skattlada.dev
```

### Run

For a local instance with sample files and in-memory data, create a `.env` file:

```dotenv
NODE_ENV=development
PORT=8443
LOG_LEVEL=debug
RP_ID=skattlada.dev
RP_NAME=Skattlåda Development
BASE_URL=https://skattlada.dev:8443
COOKIE_SECRET=replace-with-a-local-cookie-secret
CSRF_SECRET=replace-with-a-different-local-csrf-secret
MAX_INVITE_LIFETIME=P2D
DATA_PROVIDER_NAME=in-memory
FILE_PROVIDER_NAME=local
METADATA_PROVIDER_NAME=local
```

```shell
npm run dev
```

Open the root invite URL from the server log to enroll your first passkey. The in-memory provider resets when the server restarts.

### Resetting data provider schema

If you are developing with a [data provider](./CONFIG.md#data_provider_name) that has state that persists beyond a restart (eg. `google-sheets`), you can run the following command to delete the existing schema and data:

```shell
npm run schema:drop
```

> This command reads configuration from the [environment](#environment)

Then you can [apply the schema](#data-provider) again so the data provider is ready to go for more testing.

You can also run this command in dry-run mode to see the changes that would be applied:

```shell
npm run schema:drop:dry-run
```

### Checks and tests

Run the same checks as the Build workflow:

```shell
npm run build
npm run format:check
npm test
```

Tap reads the test environment from [`.taprc`](./.taprc). The tests use local fixtures and mocks and require no Google credentials.

### Unit tests

Run all unit tests:

```shell
npm run test:unit
```

Run a specific test file:

```shell
npm run test:unit ./src/app.test.ts
```

### Integration tests

Run all integration tests

```shell
npm run test:integration-all
```

Run a specific test file:

```shell
npm run test:integration-single ./src/integration-tests/simple-registration-and-signin.ts
```

## Release and deployment

Skattlåda is deployed at <https://share.twistedstream.com>.

1. [Build](./.github/workflows/build.yml) runs on every push. It installs the lockfile, compiles TypeScript, checks formatting, and runs both test suites.
2. [Release](./.github/workflows/release.yml) runs on pushes to `main` unless the head commit starts with `chore: `. It uses the commit wording to bump the package version, pushes a `v<version>` tag using `CI_GITHUB_TOKEN`, and creates a GitHub release. Build and Release are independent workflows.
3. [Deploy](./.github/workflows/deploy.yml) runs on tag pushes and can also be dispatched manually. It builds and publishes `twistedstream/skattlada:<package version>` to Docker Hub, then updates the standalone Portainer stack from [`docker-compose.yml`](./docker-compose.yml). A manual run builds and redeploys the version in `package.json` on the selected ref.
4. Portainer runs the versioned image as `skattlada-prod` and maps `HOST_PORT` to container port 8000. The public HTTPS endpoint depends on DNS and TLS termination outside this repository.

Deploy reads the Docker Hub credentials, Portainer API key, and application secrets from GitHub Actions secrets. It reads the Portainer endpoint, stack name, and application configuration from Actions variables. With the Google providers, the service account needs access to the Google Sheets database and the Drive files it serves. See [CONFIG.md](./CONFIG.md) for settings.

After a release, check the Deploy workflow, confirm the expected image tag in Portainer, and compare it with the version in the public site’s footer.

## Contribution ideas

- [ ] Add support for other data providers (eg. MongoDB)
- [ ] Add support for other file providers (eg. Dropbox)
- [ ] Support multiple file providers at once
- [ ] Make Skattlåda somehow able to share real honey
