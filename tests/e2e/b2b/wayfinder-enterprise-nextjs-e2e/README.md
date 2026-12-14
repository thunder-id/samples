# ThunderID Wayfinder Enterprise Sample E2E

Playwright suite for [`b2b/wayfinder-enterprise-nextjs`](../../../../b2b/wayfinder-enterprise-nextjs). It starts the sample from its own sources with its published SDK, signs in against a real ThunderID server, and checks:

- A new company's first admin lands in the admin workspace with every admin page
- Team and roles lists the admin through the app's company-scoped management proxy
- Signing out ends the session, and the admin's password signs them in to the admin workspace again
- An admin adds a user on Team and roles, puts them in a new group and gives the group `Wayfinder Member`, and the user then signs in to the member workspace and lists flights
- The travel policy an admin saves decides what a member can book: each flight is labelled in policy, needs approval or out of policy, the member books within it, and the app's booking API refuses an out-of-policy flight sent to it directly
- A company admin adds an OpenID Connect identity provider in the app's Enterprise SSO section and selects it, and a first-time employee then signs in through it with the company's handle and joins as a member
- The admin's own email at that identity provider links to the admin account once, after the account password, and the next enterprise sign-in goes straight to the admin workspace
- Enterprise SSO for a company with no identity provider says that none is set up

## Run

Start a ThunderID server first (see the [E2E README](../../README.md)), then, from `tests/e2e`:

```bash
npm ci
npx playwright install chromium
npm test -w b2b/wayfinder-enterprise-nextjs-e2e
```

Playwright installs the sample with `npm ci` when it has no `node_modules`, and serves it on port 3000 with the sample's own OAuth2 clients `WAYFINDER_ENTERPRISE` and `WAYFINDER_ENTERPRISE_BACKEND`. The global setup imports that client and creates the test users. Set `SAMPLES_ROOT` to run against another samples checkout, such as a `git archive` export.

The global setup imports the sample's own `thunderid-config/thunderid-config.yaml`, which needs a ThunderID server newer than 1.1.1, and sets the server-wide `defaultResourceServer` to the Wayfinder API. The app needs that setting, so do not use `E2E_SKIP_SERVER_CONFIGS` here, and run it against a disposable server. `npm run dev` fixes port 3000, shared with `quickstart-express` and `quickstart-nextjs-b2b`. Every run registers new companies and users, which stay on the server. The enterprise SSO tests start a minimal OpenID Connect provider of their own (`shared/utils/oidc-provider`) on a free local port. ThunderID refuses calls to loopback and private addresses by default, so set `server.allow_private_addresses: true` in the server's `deployment.yaml` before running them.
