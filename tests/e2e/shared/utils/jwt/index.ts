// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

/**
 * Decodes JWTs for assertion purposes only, with no signature verification. The token debug pages
 * under test do the same client-side decode.
 */

function decodeJwtPart(token: string, index: number): Record<string, unknown> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error(`Expected a JWT with 3 dot-separated parts, got ${parts.length}`);
  }
  const base64 = parts[index].replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  return JSON.parse(Buffer.from(padded, 'base64').toString('utf-8')) as Record<string, unknown>;
}

export function decodeJwtPayload(token: string): Record<string, unknown> {
  return decodeJwtPart(token, 1);
}

export function decodeJwtHeader(token: string): Record<string, unknown> {
  return decodeJwtPart(token, 0);
}

/** Every JWT in the text whose header has this `typ`. Text that only looks like a JWT is skipped. */
export function findJwtsOfType(text: string, typ: string): string[] {
  const candidates = text.match(/eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/g) ?? [];
  return candidates.filter((candidate) => {
    try {
      return decodeJwtHeader(candidate).typ === typ;
    } catch {
      return false;
    }
  });
}
