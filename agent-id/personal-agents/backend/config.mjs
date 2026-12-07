// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

// The shop API's settings, from the sample's .env (see .env.example), which its start and dev scripts load.
function setting(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set. Copy .env.example to .env in the sample's folder and set it.`);
  }
  return value;
}

// ThunderID's local install uses a self-signed certificate. It is accepted only from a ThunderID on this computer;
// a certificate from anywhere else is checked.
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
export const checksCertificate = (url) => !LOOPBACK_HOSTS.has(new URL(url).hostname);

export const config = {
  thunderidUrl: setting('THUNDERID_BASE_URL'),
  shopApiUrl: setting('SHOP_API_URL'),
  // The shop's website, the portal. The guide for personal agents names it as where the toolkit and the guide are.
  portalUrl: setting('SHOP_PORTAL_URL'),
  // The shop API's resource identifier: the audience its tokens must carry.
  audience: setting('SHOP_API_RESOURCE'),
  // The shop API's own client (thunderid-config/thunderid-config-cp.yaml). Introspection needs client
  // authentication.
  clientId: setting('SHOP_API_CLIENT_ID'),
  clientSecret: setting('SHOP_API_CLIENT_SECRET'),
  // What the assistant's toolkit needs, which the shop serves it as /agent/config.json.
  registrationAppId: setting('SHOP_REGISTRATION_APP_ID'),
  agentPort: Number(setting('SHOP_AGENT_PORT')),
};
