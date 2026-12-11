// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

/**
 * Thin wrapper over the server's `/agents` endpoint, for creating and removing the personal agents
 * the self-service suites manage.
 */

import {send, sendOk} from '../api-request/index.ts';
import {findUserByUsername} from '../users-api/index.ts';

export interface ApiAgent {
  id: string;
}

/**
 * Whether the server has the personal agent self-service API (`/users/me/agents`). Releases before
 * it answer 404, so a suite can skip what needs it.
 */
export async function supportsPersonalAgents(): Promise<boolean> {
  const response = await send('GET', '/users/me/agents?limit=1');
  return response.ok;
}

/** Creates a personal agent owned by this user, with the authorization code grant. */
export async function createPersonalAgent(ownerUsername: string, name: string): Promise<ApiAgent> {
  const owner = await findUserByUsername(ownerUsername);
  if (!owner) {
    throw new Error(`No user "${ownerUsername}" to own the personal agent`);
  }
  const response = await sendOk('POST', '/agents', {
    attributes: {name},
    inboundAuthConfig: [
      {
        config: {
          grantTypes: ['authorization_code'],
          redirectUris: ['https://agent.example.com/callback'],
          responseTypes: ['code'],
        },
        type: 'oauth2',
      },
    ],
    kind: 'personal-assistant',
    ouId: owner.ouId,
    owner: {id: owner.id, idType: 'uuid', isLocal: true},
    type: 'default',
  });
  return (await response.json()) as ApiAgent;
}

/** Deletes an agent by id. Returns false, rather than throwing, if the delete failed. */
export async function deleteAgent(agentId: string): Promise<boolean> {
  const response = await send('DELETE', `/agents/${agentId}`);
  return response.ok;
}
