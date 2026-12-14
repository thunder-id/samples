// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

/**
 * A minimal OpenID Connect provider that plays a company's own identity provider in the enterprise
 * SSO tests. It runs in the test process on a free local port, signs anyone in as the email they
 * enter on its page, and implements only what ThunderID's OpenID Connect sign-in calls: the
 * authorization code flow with the client secret in the token request body, an RS256 ID token that
 * carries ThunderID's nonce, the user info endpoint, and the JWKS endpoint ThunderID verifies the ID
 * token against.
 */

import {createHash, generateKeyPairSync, randomBytes, sign} from 'node:crypto';
import {createServer, type IncomingMessage, type ServerResponse} from 'node:http';
import type {AddressInfo} from 'node:net';

export interface OidcProvider {
  authorizationEndpoint: string;
  clientId: string;
  clientSecret: string;
  issuer: string;
  jwksEndpoint: string;
  tokenEndpoint: string;
  userInfoEndpoint: string;
  close(): Promise<void>;
}

interface PendingCode {
  claims: Record<string, unknown>;
  nonce: string;
  redirectUri: string;
}

const TOKEN_LIFETIME_SECONDS = 300;

const base64Url = (value: unknown): string => Buffer.from(JSON.stringify(value)).toString('base64url');

const escapeHtml = (value: string): string =>
  value.replace(
    /[&<>"']/g,
    (character) => ({'"': '&quot;', '&': '&amp;', "'": '&#39;', '<': '&lt;', '>': '&gt;'})[character]!,
  );

async function readForm(request: IncomingMessage): Promise<URLSearchParams> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return new URLSearchParams(Buffer.concat(chunks).toString('utf-8'));
}

function send(response: ServerResponse, status: number, body: string, contentType: string): void {
  response.writeHead(status, {'Cache-Control': 'no-store', 'Content-Type': contentType});
  response.end(body);
}

const sendJson = (response: ServerResponse, status: number, body: unknown): void =>
  send(response, status, JSON.stringify(body), 'application/json');

/** The claims of the employee who signs in with an email: the same subject for the same email. */
function employeeClaims(email: string): Record<string, unknown> {
  return {
    email,
    email_verified: true,
    family_name: 'Employee',
    given_name: 'E2E',
    sub: createHash('sha256').update(email).digest('hex').slice(0, 32),
  };
}

function signInPage(params: URLSearchParams): string {
  const hidden = ['redirect_uri', 'state', 'nonce']
    .map((name) => `<input type="hidden" name="${name}" value="${escapeHtml(params.get(name) ?? '')}">`)
    .join('');
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>E2E identity provider</title></head>
<body>
<h1>E2E identity provider</h1>
<form method="post" action="/authorize">
${hidden}
<label>Email <input name="email" type="email" required></label>
<button type="submit">Sign in</button>
</form>
</body>
</html>`;
}

/** Starts the provider with a client of its own. Close it when the test ends. */
export async function startOidcProvider(): Promise<OidcProvider> {
  const {privateKey, publicKey} = generateKeyPairSync('rsa', {modulusLength: 2048});
  const keyId = randomBytes(8).toString('hex');
  const clientId = `e2e-enterprise-${randomBytes(4).toString('hex')}`;
  const clientSecret = randomBytes(24).toString('hex');
  const codes = new Map<string, PendingCode>();
  const accessTokens = new Map<string, Record<string, unknown>>();
  let issuer = '';

  const signJwt = (payload: Record<string, unknown>): string => {
    const input = `${base64Url({alg: 'RS256', kid: keyId, typ: 'JWT'})}.${base64Url(payload)}`;
    return `${input}.${sign('sha256', Buffer.from(input), privateKey).toString('base64url')}`;
  };

  const authorize = async (request: IncomingMessage, response: ServerResponse, url: URL): Promise<void> => {
    if (request.method === 'GET') {
      if (url.searchParams.get('client_id') !== clientId || !url.searchParams.get('redirect_uri')) {
        send(response, 400, 'Unknown client or missing redirect_uri', 'text/plain');
        return;
      }
      send(response, 200, signInPage(url.searchParams), 'text/html; charset=utf-8');
      return;
    }
    const form = await readForm(request);
    const code = randomBytes(16).toString('hex');
    const redirectUri = form.get('redirect_uri') ?? '';
    codes.set(code, {claims: employeeClaims(form.get('email') ?? ''), nonce: form.get('nonce') ?? '', redirectUri});
    const target = new URL(redirectUri);
    target.searchParams.set('code', code);
    target.searchParams.set('state', form.get('state') ?? '');
    response.writeHead(302, {Location: target.toString()});
    response.end();
  };

  const token = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    const form = await readForm(request);
    if (form.get('client_id') !== clientId || form.get('client_secret') !== clientSecret) {
      sendJson(response, 401, {error: 'invalid_client'});
      return;
    }
    const pending = codes.get(form.get('code') ?? '');
    codes.delete(form.get('code') ?? '');
    if (
      form.get('grant_type') !== 'authorization_code' ||
      !pending ||
      pending.redirectUri !== form.get('redirect_uri')
    ) {
      sendJson(response, 400, {error: 'invalid_grant'});
      return;
    }
    const accessToken = randomBytes(24).toString('hex');
    accessTokens.set(accessToken, pending.claims);
    const now = Math.floor(Date.now() / 1000);
    sendJson(response, 200, {
      access_token: accessToken,
      expires_in: TOKEN_LIFETIME_SECONDS,
      id_token: signJwt({
        ...pending.claims,
        aud: clientId,
        exp: now + TOKEN_LIFETIME_SECONDS,
        iat: now,
        iss: issuer,
        nonce: pending.nonce,
      }),
      scope: 'openid profile email',
      token_type: 'Bearer',
    });
  };

  const userInfo = (request: IncomingMessage, response: ServerResponse): void => {
    const claims = accessTokens.get((request.headers.authorization ?? '').replace(/^Bearer /, ''));
    if (!claims) {
      sendJson(response, 401, {error: 'invalid_token'});
      return;
    }
    sendJson(response, 200, claims);
  };

  const server = createServer((request, response) => {
    const url = new URL(request.url ?? '/', issuer);
    const route = `${request.method} ${url.pathname}`;
    const handled = (async () => {
      if (route === 'GET /authorize' || route === 'POST /authorize') await authorize(request, response, url);
      else if (route === 'POST /token') await token(request, response);
      else if (route === 'GET /userinfo') userInfo(request, response);
      else if (route === 'GET /jwks')
        sendJson(response, 200, {keys: [{...publicKey.export({format: 'jwk'}), alg: 'RS256', kid: keyId, use: 'sig'}]});
      else send(response, 404, 'Not found', 'text/plain');
    })();
    handled.catch((error: unknown) => send(response, 500, String(error), 'text/plain'));
  });

  await new Promise<void>((resolve) => server.listen(0, resolve));
  issuer = `http://localhost:${(server.address() as AddressInfo).port}`;

  return {
    authorizationEndpoint: `${issuer}/authorize`,
    clientId,
    clientSecret,
    close: () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
    issuer,
    jwksEndpoint: `${issuer}/jwks`,
    tokenEndpoint: `${issuer}/token`,
    userInfoEndpoint: `${issuer}/userinfo`,
  };
}
