// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

/**
 * Thin wrapper over the server's `/user-types` endpoint.
 *
 * Users and applications name a user type by its key. A server built from ThunderID main keys user
 * types by `handle` (`person`); ThunderID 1.1.1, the latest release and the one CI runs, keys them
 * by `name` (`Person`). The helpers here accept either, so the same suites run on both. Drop the
 * `name` fallback once the latest release keys user types by handle.
 */

import {sendOk} from '../api-request/index.ts';

export interface ApiUserType {
  handle?: string;
  id: string;
  name?: string;
  ouId: string;
}

/** The key users and applications name this user type by: its handle, or its name on ThunderID 1.1.1. */
export function userTypeKey(type: ApiUserType): string {
  const key = type.handle ?? type.name;
  if (!key) throw new Error(`User type ${type.id} has neither a handle nor a name`);
  return key;
}

/** Every user type in the system. The list endpoint has no key filter, so this pages until done. */
export async function listUserTypes(): Promise<ApiUserType[]> {
  const pageSize = 100;
  const all: ApiUserType[] = [];

  for (let offset = 0; ; ) {
    const response = await sendOk('GET', `/user-types?limit=${pageSize}&offset=${offset}`);
    const body = (await response.json()) as {totalResults?: number; types?: ApiUserType[]};
    const page = body.types ?? [];
    all.push(...page);
    offset += page.length;
    if (page.length < pageSize || offset >= (body.totalResults ?? offset)) {
      return all;
    }
  }
}

/** The user type with this key: a handle, or a name on ThunderID 1.1.1. */
export async function findUserType(key: string): Promise<ApiUserType | undefined> {
  const types = await listUserTypes();
  return types.find((type) => type.handle === key || type.name === key);
}

/** The built-in user type for people: handle `person`, or name `Person` on ThunderID 1.1.1. */
export async function findPersonUserType(): Promise<ApiUserType> {
  const types = await listUserTypes();
  const person = types.find((type) => type.handle === 'person' || type.name === 'Person');
  if (!person) throw new Error('GET /user-types returned no person user type');
  return person;
}
