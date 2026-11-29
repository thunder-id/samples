![ThunderID Next.js Redis Session Store Sample](https://raw.githubusercontent.com/thunder-id/samples/main/.github/assets/banners/redis-session-store-nextjs.png)

# ThunderID Next.js Redis Session Store Sample

A Next.js app that keeps its sessions in Redis with the [ThunderID Next.js SDK](https://www.npmjs.com/package/@thunderid/nextjs) (`@thunderid/nextjs`) through its `storage` option and `createRedisStorage()`. The session cookie carries only an encrypted reference to the session. The access, refresh, and ID tokens stay in Redis.

You run two instances of the app against one Redis, the way a load-balanced deployment would, and see:

| What | Where to look |
|---|---|
| A session cookie of a few hundred bytes, with no tokens in it | The **Session cookie** tile on the home page |
| One session shared by both instances | Sign in on port 3000, then open port 3001 |
| The session as Redis holds it, and its time to live | The **In Redis** card, with each token shown only by its length, and the **Kept in Redis for** tile |
| A session ended from the server, on every instance at once | **End session** under **Try it** |

## Prerequisites

- Node.js 20 or later
- Docker, to run Redis, or any Redis 6 or later
- A running ThunderID server (`https://localhost:8090` by default)

## Get the sample

Download the latest zip from the [releases](https://github.com/thunder-id/samples/releases?q=sample%2Fpatterns%2Fredis-session-store-nextjs&expanded=true), or copy the source:

```bash
npx degit thunder-id/samples/patterns/redis-session-store-nextjs my-app
cd my-app
```

## Configure

1. In the ThunderID Console, create a **Next.js** application that uses the redirect-based flow. Register both instances as redirect URLs:

   ```text
   http://localhost:3000
   http://localhost:3001
   ```

   Copy the application's client ID and client secret from its **Credentials** tab.

2. Create your `.env`:

   ```bash
   cp .env.example .env
   ```

   | Variable | Description |
   |---|---|
   | `NEXT_PUBLIC_THUNDERID_BASE_URL` | Base URL of your ThunderID server. |
   | `NEXT_PUBLIC_THUNDERID_CLIENT_ID` | Client ID of the application. |
   | `THUNDERID_CLIENT_SECRET` | Client secret of the application. Server-only. |
   | `THUNDERID_SESSION_SECRET` | Encrypts the session cookie. Generate it with `openssl rand -base64 32`. Every instance must use the same value. |
   | `REDIS_URL` | The Redis that keeps the sessions. Every instance must use the same one. Defaults to `redis://localhost:6379`. |
   | `NEXT_PUBLIC_INSTANCE_URLS` | The instances, comma separated, for the switch in the nav and the **Try it** links. Defaults to `http://localhost:3000,http://localhost:3001`. Change it if you run the instances on other ports. |
   | `NODE_TLS_REJECT_UNAUTHORIZED` | Set to `0` in the example to accept a local server's self-signed certificate. Local development only. |

## Run

Start Redis:

```bash
npm run redis
```

Build the app once, then start two instances in two terminals:

```bash
npm install
npm run build
npm start
```

```bash
npm run start:second
```

Open [http://localhost:3000](http://localhost:3000) and sign in. Then switch to `:3001` in the nav, or follow **Open the instance on port 3001**. You are signed in there too, served by another process. Browsers send cookies regardless of the port, so both instances receive the same reference, and both read the session from Redis.

The instances run with `next start`, so the cookie is `Secure`. Chrome and Firefox accept a `Secure` cookie on `http://localhost`. If your browser drops the cookie and you stay signed out, use one of them.

## End a session from the server

Under **Try it**, click **End session**. It deletes the session's key from Redis. The browser still has its cookie, but the cookie now points at nothing: reload either instance and you are signed out, and the SDK clears the cookie.

Any process that reaches Redis can do the same, which is how an administrator would end a session:

```bash
docker exec redis-session-store-nextjs-redis redis-cli --scan --pattern 'thunderid:*:*:session:*'
docker exec redis-session-store-nextjs-redis redis-cli DEL thunderid:0:<client id>:session:<session id>
```

A session kept in the cookie, the SDK's default, cannot be ended this way, since only the browser can delete the cookie.

## How it works

| File | What it does |
|---|---|
| `lib/storage.ts` | Creates the Redis client and turns it into a storage with `createRedisStorage()` |
| `app/layout.tsx` | Passes the storage to `ThunderIDProvider`, which uses it for sign-in, server actions, and server components |
| `proxy.ts` | Passes the storage to `thunderIDProxy()`, which reads each request's session from it and writes refreshed tokens back. On Next.js 16 the proxy runs on the Node.js runtime, which the Redis client needs |
| `app/actions.ts` | **End session**: deletes the session's key from Redis |
| `app/page.tsx` | Shows the cookie size, the session's Redis key and time to live, and the fields Redis holds for it, with each token replaced by its length so the page never sends the tokens to the browser |
| `lib/instances.ts` | Reads the instances from `NEXT_PUBLIC_INSTANCE_URLS`, for the switch in the nav |

Each session is stored under `thunderid:0:<client id>:session:<session id>` and expires with the session cookie, so Redis drops sessions the browser no longer holds. When two instances refresh the same session at once and the refresh token rotates, the one that loses the race reads the tokens the other one stored instead of signing the user out.

## Learn more

- [`ThunderIDProvider` reference](https://thunderid.dev/docs/sdks-and-tools/nextjs/apis/thunderid-provider)
- [Next.js SDK reference](https://thunderid.dev/docs/sdks-and-tools/nextjs/overview)

## License

Apache License 2.0. See [LICENSE](https://github.com/thunder-id/samples/blob/main/LICENSE).
