// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

// The ThunderID Vue SDK calls ThunderID straight from the browser, so ThunderID's `cors` server config must
// allow this origin (thunderid-config/thunderid-config-cp.yaml sets it), and the browser must trust ThunderID's
// certificate (mkcert can issue a trusted one). Either failure looks like a CORS error in the browser.
// The dev server's proxy is not subject to CORS and does not check certificates, so comparing a direct request
// with a proxied one tells them apart from ThunderID being down.
import { config } from './config.js';

const DISCOVERY = '/.well-known/openid-configuration';

async function reachable(url) {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}

// Returns { title, message } saying what is wrong, or null when the portal can talk to ThunderID.
export async function checkThunderID() {
  if (await reachable(config.thunderidUrl + DISCOVERY)) return null;
  if (await reachable('/thunderid' + DISCOVERY)) {
    return {
      title: 'The browser cannot call ThunderID',
      message: `ThunderID at ${config.thunderidUrl} is running, but it does not accept requests from ${window.location.origin}, or the browser does not trust its certificate.`,
    };
  }
  return {
    title: 'ThunderID is not reachable',
    message: `There is no response from ThunderID at ${config.thunderidUrl}.`,
  };
}
