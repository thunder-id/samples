// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

// Checks ThunderID access tokens by asking ThunderID about each one (token introspection, RFC 7662). ThunderID
// checks the signature and expiry, and also says whether the token is still active: a token stays well formed
// after it is revoked, for example when its owner or an administrator suspends the agent, or the account is
// suspended or deleted. The answer carries the audience, the subject, the acting agent (act.sub) and the
// permissions (scope).
import https from 'node:https';
import http from 'node:http';
import { checksCertificate, config } from './config.mjs';

function request(url, options, body) {
  const client = url.startsWith('https:') ? https : http;
  return new Promise((resolve, reject) => {
    const req = client.request(url, { ...options, rejectUnauthorized: checksCertificate(url) }, (res) => {
      let text = '';
      res.on('data', (chunk) => { text += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(text) });
        } catch (err) {
          reject(err);
        }
      });
    });
    req.on('error', reject);
    req.end(body);
  });
}

let discovery;

// loadDiscovery reads ThunderID's discovery document once. When ThunderID cannot be reached, the shop cannot
// check tokens, so the request is refused as unavailable rather than as a bad token or a fault of the shop.
async function loadDiscovery() {
  if (!discovery) {
    const url = `${config.thunderidUrl}/.well-known/openid-configuration`;
    let result;
    try {
      result = await request(url, { method: 'GET' });
    } catch (err) {
      console.error(`GET ${url} failed: ${err.message || err.code}`);
      throw new ApiError(503, 'temporarily_unavailable', 'the shop could not reach ThunderID to check the token');
    }
    if (result.status !== 200) {
      throw new ApiError(503, 'temporarily_unavailable', `ThunderID's discovery document returned ${result.status}`);
    }
    discovery = result.body;
  }
  return discovery;
}

// introspect asks ThunderID about the token with the shop API's client credentials (client_secret_basic). If
// ThunderID cannot answer, the shop refuses the request rather than trust a token it cannot check.
async function introspect(token) {
  const { introspection_endpoint: endpoint } = await loadDiscovery();
  const basic = Buffer.from(`${encodeURIComponent(config.clientId)}:${encodeURIComponent(config.clientSecret)}`).toString('base64');
  let result;
  try {
    result = await request(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: `Basic ${basic}` },
    }, new URLSearchParams({ token }).toString());
  } catch {
    throw new ApiError(503, 'temporarily_unavailable', 'the shop could not check the token with ThunderID');
  }
  if (result.status !== 200) {
    throw new ApiError(503, 'temporarily_unavailable', `ThunderID refused the shop's introspection request (${result.status})`);
  }
  return result.body;
}

// ApiError is a refusal the API answers with its status, an OAuth error code and a description.
export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// verifyToken returns the caller described by a ThunderID access token, or throws ApiError.
export async function verifyToken(token) {
  const result = await introspect(token);
  if (result.active !== true) {
    throw new ApiError(401, 'invalid_token', 'the token is not active: it expired or was revoked, or its owner or assistant was suspended or deleted');
  }
  const audiences = Array.isArray(result.aud) ? result.aud : [result.aud];
  if (!audiences.includes(config.audience)) {
    throw new ApiError(401, 'invalid_token', `token is not for ${config.audience}`);
  }
  return {
    userId: result.sub,
    agentId: result.act?.sub ?? null,
    permissions: (result.scope ?? '').split(' ').filter(Boolean),
  };
}

// The permissions the shop understands: the cart, the order history, and placing orders, which charges the
// customer's saved card. Each is granted on its own, so an owner can let an assistant fill the cart and keep checkout
// for themselves.
export const PERMISSION_MANAGE_CART = 'cart:manage';
export const PERMISSION_VIEW_ORDERS = 'orders:view';
export const PERMISSION_PLACE_ORDERS = 'orders:place';

export function requirePermission(caller, permission) {
  if (!caller.permissions.includes(permission)) {
    throw new ApiError(403, 'insufficient_scope', `${permission} is required`);
  }
}
