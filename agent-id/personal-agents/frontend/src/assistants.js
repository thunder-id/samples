// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

// The names of the owner's assistants, so the cart and the orders say which one added or placed something. The
// shop records only the agent's ID (act.sub). The list comes from ThunderID's self-service API through the Vue
// SDK, and is read again whenever the Assistants tab changes the owner's agents.
import { computed } from 'vue';
import { AgentQueryKeys, PERSONAL_AGENT_KIND, getMeAgents, useResourceQuery, useThunderID } from '@thunderid/vue';

export function useAssistantNames() {
  const { baseUrl, instanceId } = useThunderID();
  const query = useResourceQuery(
    () => [AgentQueryKeys.ME_AGENTS, { names: true }],
    () => getMeAgents({ baseUrl, instanceId, kind: PERSONAL_AGENT_KIND, limit: 100 }),
  );
  const names = computed(() => new Map((query.data.value?.agents ?? [])
    .map((agent) => [agent.id, agent.display ?? agent.attributes?.name])));
  // nameOf returns the assistant's name, or a description for one that has been deleted.
  return (agentId) => names.value.get(agentId) ?? 'your assistant';
}
