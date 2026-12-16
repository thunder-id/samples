// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

// The shop's guide for personal agents, which the shop serves at /agent.txt, and what an owner tells their agent.
export const guideUrl = `${window.location.origin}/agent.txt`;

export const tryItMessage = `Read ${guideUrl} to connect with my Goodfind account.`;

// registeredMessage is what an owner who registered their assistant in the portal tells it: the guide and the
// client ID, which the guide has the agent save instead of registering itself.
export const registeredMessage = (agent) => `Read ${guideUrl} to connect with my Goodfind account. I registered `
  + `you in the Goodfind portal as my assistant "${agent.name}", with the client ID ${agent.clientId}.`;
