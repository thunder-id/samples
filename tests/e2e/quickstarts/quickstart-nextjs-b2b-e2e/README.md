# ThunderID Next.js B2B Quickstart E2E

Playwright suite for [`quickstarts/quickstart-nextjs-b2b`](../../../../quickstarts/quickstart-nextjs-b2b). It starts the sample from its own sources with its published SDK, signs in against a real ThunderID server, and checks:

- Registering a company signs its first admin in to it, with the company and the `Next.js B2B Admin` role in the token
- Registering with a shared account (**I work with several companies**) keeps the account in the Default organization unit and makes it the new company's `Next.js B2B Admin`
- An account shared into two companies switches between them on the server, with the device secret. It holds no role there, so its token carries no roles and no `org`, and the app hides the Enterprise SSO section
- The device secret stays on the app's server: during sign-in and a switch the browser calls no token endpoint, and nothing it can read on the app's origin holds a device secret
- After an administrator revokes the account's sessions (`DELETE /sessions`), a switch sends it to the other company's sign-in, which asks for the password again
- A company admin adds an OpenID Connect identity provider in the app's Enterprise SSO section and selects it, and a first-time employee then signs in through it with the company's handle and joins as `Next.js B2B Member`
- The identity provider one company plugs in does not apply to another: enterprise SSO for a company without one says none is set up
- Signing out ends the session, so the next sign-in asks for credentials

## Run

Start a ThunderID server first (see the [E2E README](../../README.md)), then, from `tests/e2e`:

```bash
npm ci
npx playwright install chromium
npm test -w quickstarts/quickstart-nextjs-b2b-e2e
```

Playwright installs the sample with `npm ci` when it has no `node_modules`, and serves it on port 3000 with the sample's own OAuth2 client `NEXTJS_B2B_QUICKSTART`. The global setup imports that client and creates the test users. Set `SAMPLES_ROOT` to run against another samples checkout, such as a `git archive` export.

The global setup imports the sample's own `thunderid-config/thunderid-config.yaml`, which needs a ThunderID server newer than 1.1.1. Its redirect URIs fix port 3000, shared with `quickstart-express` and `wayfinder-enterprise-nextjs`. The import sets the server-wide `defaultResourceServer`, which gives the token its `org` scope; with `E2E_SKIP_SERVER_CONFIGS=true` the suite skips those checks, and the enterprise SSO tests, since the app shows the Enterprise SSO section only to a token with `org`. Every run registers new companies, which stay on the server. The enterprise SSO tests start a minimal OpenID Connect provider of their own (`shared/utils/oidc-provider`) on a free local port. ThunderID refuses calls to loopback and private addresses by default, so set `server.allow_private_addresses: true` in the server's `deployment.yaml` before running it.
