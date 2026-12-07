![ThunderID Personal Agents Sample](https://raw.githubusercontent.com/thunder-id/samples/main/.github/assets/banners/personal-agents.png)

# ThunderID Personal Agents Sample

Goodfind, an online shop whose customers connect their own AI assistant. A customer points their AI agent, such
as Claude Code, to the shop's guide for personal agents, at `/agent.txt`, and asks it to connect to their account.
The assistant registers itself as the customer's personal agent, the customer approves it from an invite link the
assistant opens for them, and the assistant then fills the customer's cart and places orders through the shop API,
with a token that names the customer as the subject and the agent as the actor. The token carries only the
permissions the customer approved, so a customer can let their assistant fill the cart and keep checkout for
themselves. The customer manages their assistants in the shop's portal, built with Vue and the
[ThunderID Vue SDK](https://www.npmjs.com/package/@thunderid/vue) (`@thunderid/vue`).

It shows the four things a service needs when customers bring their own agents:

| | What happens | What the shop gets |
|---|---|---|
| **Register** | The assistant registers itself with its public key, and its owner approves it from an invite link | An agent that exists only because a known customer said so |
| **Own credentials** | The assistant has its own key pair, and the private key never leaves its machine | A client that proves who it is, separately from its owner |
| **Delegate** | The owner signs in and consents to specific permissions | A token that names the owner (`sub`) and the agent (`act.sub`), for the shop only, with only the approved permissions |
| **Revoke** | The owner or the shop's administrator suspends the assistant | The assistant's next request is refused |

## Prerequisites

- Node.js 22.13 or later
- An AI agent that can run shell commands, which plays the assistant. The sample is tested with
  [Claude Code](https://claude.com/claude-code); other agents, such as Codex or Gemini CLI, can follow the same
  guide.
- A running ThunderID quickstart, with its Data Plane at `https://localhost:8090` and its Control Plane at
  `https://localhost:8095`. The sample needs a ThunderID built from `main`: its registration flow uses the invite
  executor's `exposeInviteLink` property, which no release has yet, and importing it into v2.0.0-m2 fails.
- Your browser trusts ThunderID's local certificate: open `https://localhost:8090` once and accept it.

## Get the sample

Download the latest zip from the [releases](https://github.com/thunder-id/samples/releases?q=personal-agents&expanded=true), or copy the source:

```bash
npx degit thunder-id/samples/agent-id/personal-agents my-app
cd my-app
```

## Configure

The sample's settings live in one file, `.env`, which every part reads. ThunderID needs the sample's resources,
which come in one file: you import it into the Control Plane, which deploys it to the Data Plane.

1. Copy `.env.example` to `.env`. Each setting in it has a comment, and the defaults work with a ThunderID
   quickstart.
2. Generate a client secret for the shop API, for example with `openssl rand -hex 24`, and set it as
   `SHOP_API_CLIENT_SECRET` in `.env` and in `thunderid-config/thunderid-config-cp.env`.
3. Choose passwords for the demo customers, john and bob, and set them as `SHOP_JOHN_PASSWORD` and
   `SHOP_BOB_PASSWORD` in `thunderid-config/thunderid-config-cp.env`.
4. In the Control Plane Console (`https://localhost:8095/console`, or `https://localhost:5193/console` with
   `make run`), choose **Import / Export**, then **Import**, and import `thunderid-config-cp.yaml` with
   `thunderid-config-cp.env` as its environment variables file.
5. Wait for the Control Plane to deploy it to the Data Plane.

`thunderid-config-cp.env` shares its variable names with `.env`, so change a shared value in both files. The
import replaces ThunderID's `cors` list, so add any origin of your own to `thunderid-config-cp.yaml` before
importing.

#### Environment variables in `thunderid-config/thunderid-config-cp.env`

The client secret and the passwords are empty in the sample, so set your own. The other defaults work as they are.

| Variable | Description |
|---|---|
| `SHOP_PORTAL_URL` | Where the portal runs: the Goodfind Portal application's URL and redirect URIs, and the origin the `cors` server config allows |
| `SHOP_PORTAL_CLIENT_ID` | Client ID of the Goodfind Portal application |
| `SHOP_API_RESOURCE` | Identifier of the Goodfind API resource server, the audience of the tokens the shop API accepts |
| `SHOP_API_CLIENT_ID`, `SHOP_API_CLIENT_SECRET` | Credentials of the shop API's own client, which it introspects tokens with |
| `SHOP_JOHN_PASSWORD`, `SHOP_BOB_PASSWORD` | Passwords of the demo customers, john and bob |

#### Environment variables in `.env`

Set `SHOP_API_CLIENT_SECRET` to the secret you set in `thunderid-config-cp.env`. The other defaults match the
import and a ThunderID quickstart.

| Variable | Description |
|---|---|
| `THUNDERID_BASE_URL` | Base URL of the ThunderID Data Plane, which the shop API, the browser and the toolkit call |
| `SHOP_PORTAL_URL` | Where browsers and agents reach the portal, the shop's website. Same as in `thunderid-config-cp.env`. |
| `SHOP_PORTAL_PORT` | The port the portal's dev server listens on. Empty to use `SHOP_PORTAL_URL`'s port. |
| `SHOP_PORTAL_CLIENT_ID` | Client ID of the Goodfind Portal application |
| `SHOP_PORTAL_APP_ID` | ID of the Goodfind Portal application, which the **Register manually** form starts its registration flow with |
| `SHOP_API_URL` | Where the shop API listens. The portal proxies to it, so it stays on this computer. |
| `SHOP_API_RESOURCE` | The audience of the tokens the shop API accepts |
| `SHOP_API_CLIENT_ID`, `SHOP_API_CLIENT_SECRET` | Credentials of the shop API's own client |
| `SHOP_REGISTRATION_APP_ID` | ID of the Goodfind Assistant Registration application, whose self registration flow the toolkit runs |
| `SHOP_AGENT_PORT` | The port the toolkit serves its sign-in callback on |

## Run

```bash
npm install
npm run dev
```

`npm run dev` runs the shop API and the portal together, and restarts the shop API when its code changes.
`npm start` does the same without the restarts. Ctrl+C stops them both. Point your agent to the shop's
guide at [http://localhost:5173/agent.txt](http://localhost:5173/agent.txt), as [Try it](#try-it) shows, or open
[http://localhost:5173](http://localhost:5173) and sign in as john with the password you set.

### On public URLs

The portal and ThunderID can run behind public URLs, such as ngrok tunnels, for example to show the sample from
another device. The portal is the shop's website: agents read the guide and call the shop API through it, so the
shop API stays on this computer.

1. Start a tunnel to the portal and one to ThunderID's Data Plane, each on its own domain, for example
   `ngrok http 5173` and `ngrok http https://localhost:8090`.
2. In the Data Plane's `deployment.yaml`, set `server.public_url` to ThunderID's tunnel URL, and restart
   ThunderID. Its issuer, endpoints and sign-in pages then use that URL. With `make run`, the sign-in pages run on
   their own dev server (`https://localhost:5190/gate`), which needs a tunnel of its own.
3. In `.env`, set `THUNDERID_BASE_URL` to ThunderID's tunnel URL, `SHOP_PORTAL_URL` to the portal's, and
   `SHOP_PORTAL_PORT=5173`.
4. Set the same `SHOP_PORTAL_URL` in `thunderid-config/thunderid-config-cp.env`, and import it again, so ThunderID
   takes the portal's new URL for its redirect URIs and its `cors` list. Then run `npm run dev`.
5. Open the portal at its tunnel URL, and give your agent `<SHOP_PORTAL_URL>/agent.txt`. A toolkit installed
   before keeps the old URLs in `~/.goodfind/config.json`: download it again from
   `<SHOP_PORTAL_URL>/agent/config.json`.

The assistant still runs on the computer where you approve its sign-in: ThunderID sends the sign-in back to the
toolkit at `http://localhost:7070/callback` on that computer.

## Try it

### Register and use an assistant

Connect an assistant to john's account and let it shop for them, without opening the portal.

1. Start a new session of your agent, in an empty folder outside this sample, and ask: "Read
   http://localhost:5173/agent.txt to connect with my Goodfind account."
2. The agent installs the shop's toolkit. If it asks what name to register under, answer, for example "John's
   Claude Code". Check the details it will register with and approve them. The agent shows the full invite link and
   opens it in your browser.
3. Sign in as `john`, then click **Approve**.
4. Copy the client ID the page shows, and paste it into the agent. The agent says it is connected, and asks what
   you would like to do.
5. Ask "Find me a water bottle and add it to my cart." The agent searches the catalog, which needs no sign-in.
   When the browser opens, sign in as john and allow the permissions. The agent adds the bottle to john's cart.
6. Ask "Order what's in my cart." The agent shows the cart and its total, and places the order once you confirm.

The page shows the agent ID and the client ID only once. In the portal, what the assistant adds to the cart is
marked **Added by your assistant**, and the orders it places **Placed by your assistant**. Also try allowing
`cart:manage` and `orders:view` but not `orders:place`, and then asking for an order: the shop refuses it, and the
agent leaves checkout to you in the portal. Signing in as bob in step 5 fails too: ThunderID accepts only the
assistant's owner.

The guide has the agent install the toolkit in `~/.goodfind`, which keeps its key and its registration. Delete it
to start over. The agent keeps nothing else between sessions, so in a new session point it to the guide again with
what you want: for example, "Read http://localhost:5173/agent.txt, then add a pocket guide to birds to my cart." The
portal's **For personal agents** page, [localhost:5173/for-agents](http://localhost:5173/for-agents), which the
toggle in its top bar opens, shows the guide and the message to copy. To register an assistant in the portal
instead, sign in, open **Assistants** and use **Register manually**: the portal then gives you a message that points
the agent to the guide with its client ID.

### Manage your assistants

Suspend, resume and delete john's assistant from the portal.

1. As john, open **Assistants**. It lists the assistants they own and their status.
2. Choose the assistant, click **Suspend**, then ask the assistant what is in your cart. The shop refuses it.
3. Click **Resume**, then ask again. Sign in as john when the browser opens, and the assistant gets the cart.
4. Click **Delete assistant** to remove the assistant for good.

**Suspend all**, above the list, suspends every assistant at once. A suspended assistant keeps its credentials, so
resuming it is enough to use it again.

## How it works

The owner's assistant gets its own identity from ThunderID, the owner approves it and decides what it may do,
and the shop checks every call it makes with ThunderID. Either the owner or the shop can suspend it.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/overview-dark.svg">
  <img src="docs/images/overview-light.svg" alt="The customer owns their AI assistant. 1: the assistant registers itself and its public key with ThunderID. 2: the assistant opens, for the customer, the invite link ThunderID returned to it. 3: the customer signs in and approves the assistant. 4: the customer signs in and consents. 5: the assistant gets a token with its own key. 6: the assistant calls the shop API. 7: the shop asks ThunderID whether the token is still active. 8: the customer or the shop administrator can suspend the assistant.">
</picture>

### 1. The assistant registers itself

The owner pastes a one-line message that points the assistant to the shop's guide for personal agents, which the
shop serves at `/agent.txt`. The guide tells the assistant how to install the shop's toolkit, register, get access and
work with the shop. The toolkit runs the Goodfind Assistant Registration application's self registration flow
through ThunderID's flow API. The application has no OAuth client, so nothing in this flow can produce a token.

```mermaid
sequenceDiagram
    autonumber
    participant U as Owner
    participant A as Assistant
    participant T as ThunderID

    U->>A: Read the shop's guide to connect with my account
    A->>A: Read /agent.txt, install the toolkit and its settings
    A->>A: Create its key pair on first use
    A->>A: Choose its name, asking the owner only if it does not know their first name
    A->>U: Show the details it will register with
    U-->>A: Approve them
    A->>T: Start the self registration flow
    T-->>A: Ask for the agent's details
    A->>T: Name, model provider, redirect URI, public key
    T-->>A: An invite link, and a request for its token
    A->>U: Show the invite link and open it in the browser
```

The assistant sends its public key as a JWKS document, not a JWKS URI, so ThunderID keeps the key with the agent
and never calls the assistant's machine to fetch it. The private key stays in the toolkit's `.keys` folder.

The flow's Generate Invite step sets `exposeInviteLink`, so ThunderID returns the link to the assistant instead of
emailing it. The flow then waits for the link's token, which ThunderID's invite page sends when the link is opened,
so the assistant's part ends there.

### 2. The owner approves it

The link continues the same flow in the owner's browser, on ThunderID's sign-in pages. Having the link proves
nothing about who opened it, so the flow calls the approval flow, which signs the owner in with their username and
password.

```mermaid
sequenceDiagram
    autonumber
    participant U as Owner's browser
    participant T as ThunderID
    participant A as Assistant

    U->>T: Open the invite link
    T->>T: Verify the link
    T-->>U: Sign in to approve your assistant
    U->>T: Username and password
    T->>T: Sign the owner in to the flow
    T-->>U: Approve your assistant?
    U->>T: Approve
    T->>T: Create the personal agent, owned by the owner
    T-->>U: The agent ID and client ID, shown once
    U->>A: Paste the client ID
    A->>T: Authorization request, to check the client ID
    A->>A: Save it
    A->>U: Registered: what would you like to do at the shop?
```

ThunderID creates the agent as an OAuth client of its own: the authorization code grant only, PKCE, and
`private_key_jwt` with the public key it registered. It has no client secret, it signs in through the Goodfind
Assistant Sign-in Flow, and ThunderID asks the owner for consent every time it signs in.

### 3. The owner delegates access

Registering gives the assistant no access to the owner's cart or orders. When the owner first asks for something
there, such as adding a product to the cart, the assistant runs `login`: a standard authorization code flow that
only the owner can complete, with the assistant proving it holds its key.

```mermaid
sequenceDiagram
    autonumber
    participant A as Assistant
    participant U as Owner's browser
    participant T as ThunderID

    A->>A: Serve its callback on localhost:7070
    A->>U: Open the authorization request
    U->>T: Authorize, with PKCE and the shop API as resource
    T-->>U: Sign in to approve your assistant
    U->>T: The owner's username and password
    T->>T: Accept only the agent's owner
    T-->>U: Consent: cart:manage, orders:view, orders:place
    U->>T: Allow
    T-->>U: Redirect to the assistant's callback with a code
    U->>A: The code
    A->>T: Token request: code, PKCE verifier, signed client assertion
    T-->>A: Access token for the shop API
```

The access token names the owner as `sub` and the agent as `act.sub`, its audience is the shop API, and it holds
only the permissions the owner both has and approved:

```json
{
  "sub": "<the owner's user ID>",
  "act": { "sub": "<the agent's ID>" },
  "aud": "https://goodfind.sample.local/api",
  "scope": "cart:manage orders:view orders:place"
}
```

When the token expires, the guide has the agent run `login` again.
The client assertion is built in `backend/agent/shop-agent.mjs`.

### 4. The assistant calls the shop

The shop API asks ThunderID about the token on every request (introspection). ThunderID checks its signature and
expiry, and says whether it is still active, which is the only place a revocation shows. Its answer carries the
audience, the owner, the acting agent and the permissions, so the shop decodes nothing itself.

```mermaid
sequenceDiagram
    autonumber
    participant A as Assistant
    participant B as Shop API
    participant T as ThunderID

    A->>B: GET /api/cart with the access token
    B->>T: Introspect the token, as the goodfind-api client
    T-->>B: active: true, aud, sub, act, scope
    B->>B: Check the audience and cart:manage
    B-->>A: The cart, for the owner, through the agent
```

Each route needs its own permission:

| Route | Permission | What it does |
|---|---|---|
| `GET /api/products` | none | The catalog, which anyone can browse |
| `GET /api/cart` | `cart:manage` | The cart |
| `POST /api/cart/items`, `PUT /api/cart/items/<product ID>` | `cart:manage` | Add a product, or set its quantity |
| `GET /api/orders` | `orders:view` | The order history |
| `POST /api/orders` | `orders:place` | Order everything in the cart, charged to the saved card |

What the agent adds to the cart is marked as added by the agent, and the orders it places as placed by it. Before an
order, the guide has the assistant show the owner the cart and its total, and wait for them to confirm.
If ThunderID cannot answer the introspection, the shop refuses the request rather than trust a token it cannot
check. The shop's token checks are in `backend/auth.mjs`.

### 5. Suspending an assistant

Suspending an assistant revokes its tokens and holds it, so it cannot get new ones.

```mermaid
sequenceDiagram
    autonumber
    participant U as Owner
    participant T as ThunderID
    participant A as Assistant
    participant B as Shop API

    U->>T: Suspend the assistant, from the portal
    T->>T: Revoke its tokens, add the owner's hold
    A->>B: GET /api/cart with its token
    B->>T: Introspect the token
    T-->>B: active: false
    B-->>A: 401 invalid_token
    A->>T: login: authorization request
    T-->>A: unauthorized_client
```

The owner manages their assistants in the portal with the Vue SDK's `PersonalAgentList` and
`PersonalAgentDetails` components, which call ThunderID's self-service API (`/users/me/agents`). The shop's
administrator suspends the assistant, or its owner, whose personal agents are suspended with them, from the Data
Plane's Admin Console. Each party's suspension is a separate hold, and each party lifts only its own. Once no hold is
left, the assistant can get tokens again after a new `login`. Its old tokens stay revoked.

### What this sample does not do

- **Revocation reaches the shop only through introspection.** The shop asks ThunderID on every request; nothing is
  pushed to it.
- **No sign-up.** Customers are the demo users `thunderid-config-cp.yaml` creates; the portal's registration flow
  registers only assistants.
- **No refresh tokens for the assistant.** The registration gives it only the authorization code grant, so the
  owner signs it in again when its token expires.

## Where things are

```text
personal-agents/
├── .env.example                      Every setting the sample reads, with a comment for each
├── thunderid-config/
│   ├── thunderid-config-cp.yaml      Control Plane import: users, role, applications, flows, resource server, cors
│   └── thunderid-config-cp.env       The variables the import takes
├── frontend/                         The Goodfind portal, in Vue, at http://localhost:5173
│   ├── vite.config.js                Dev server: passes the browser its settings, proxies the shop API and ThunderID
│   └── src/
│       ├── CustomerZone.vue          ThunderIDProvider for customers, around the home and For personal agents pages
│       ├── CustomerShell.vue         The customer pages' header, with who is signed in, and footer
│       ├── CustomerHome.vue          The home page: how assistants connect, or, once signed in, the customer's tabs
│       ├── ForAgents.vue             The For personal agents page: the shop's guide for personal agents
│       ├── api.js                    Shop API calls, and the registration flow behind Register manually
│       ├── shop.js                   The catalog, cart and orders the Shop, Cart and Orders tabs share
│       ├── guide.js                  The guide's address, and the messages the owner gives their agent
│       └── components/               The Shop, Cart, Orders, Account and Assistants tabs (Assistants with the SDK's
│                                     personal agent components), the top bar's For humans / For personal agents
│                                     toggle, the header and footer, and copyable messages
├── backend/                          The Goodfind API, at http://localhost:4000
│   ├── server.mjs                    Routes, the guide at /agent.txt, and the toolkit's files at /agent
│   ├── agent-guide.txt               The guide for personal agents: setup, registration, access, rules
│   ├── auth.mjs                      Token checks: introspection, audience, scopes
│   ├── catalog.mjs                   What the shop sells
│   ├── store.mjs                     Carts and orders in data/shop.json
│   └── agent/
│       └── shop-agent.mjs            The assistant's toolkit: register, login, shop calls
└── docs/images/                      The images in this README
```

The shop keeps carts and orders in `backend/data/shop.json`, and does not
use any database. It takes no payment: an order is charged to a saved card that does not exist.

## Learn more

- [Let Customers Bring Their Own Personal Agent](https://thunderid.dev/docs/next/use-cases/ai-agents/personal-assistants/overview)
- [Vue SDK reference](https://thunderid.dev/docs/next/sdks-and-tools/vue/overview)

## License

Apache License 2.0. See [LICENSE](https://github.com/thunder-id/samples/blob/main/LICENSE).
