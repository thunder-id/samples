// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

// Calls to the shop API and to ThunderID's flow execution API, both through the dev server proxy, with the
// signed-in user's token (see session.js).
import { config } from './config.js';

// send makes a call and returns the response body. An error status returns { status, data } as the error, so each
// caller says what went wrong in its own words.
async function send(session, requestConfig) {
  try {
    return (await session.request(requestConfig)).data;
  } catch (err) {
    if (!err.response) throw err;
    const { data, status } = err.response;
    throw Object.assign(new Error(err.message), { status, data: data && typeof data === 'object' ? data : {} });
  }
}

async function shop(session, method, path, body) {
  try {
    return await send(session, { url: path, method, data: body });
  } catch (err) {
    if (!err.status) throw err;
    throw new Error(err.data.error_description ?? err.data.error ?? `Request failed (${err.status})`);
  }
}

export const getProducts = (session) => shop(session, 'GET', '/api/products');
export const getCart = (session) => shop(session, 'GET', '/api/cart');
export const addToCart = (session, productId, quantity) => shop(session, 'POST', '/api/cart/items', { productId, quantity });
export const setCartQuantity = (session, productId, quantity) => shop(session, 'PUT', `/api/cart/items/${encodeURIComponent(productId)}`, { quantity });
export const getOrders = (session) => shop(session, 'GET', '/api/orders');
export const placeOrder = (session) => shop(session, 'POST', '/api/orders');

// flowError reads an error from a flow response, whose messages are i18n objects with a default value.
function flowError(error, fallback) {
  const text = (message) => (typeof message === 'string' ? message : message?.defaultValue);
  return error ? `${text(error.message) ?? error.code}: ${text(error.description) ?? ''}` : fallback;
}

async function flowStep(session, payload) {
  let data;
  try {
    // The signed-in user's token makes them the owner of the agent the flow creates.
    data = await send(session, { url: '/flow/execute', method: 'POST', data: payload });
  } catch (err) {
    if (!err.status) throw err;
    throw new Error(flowError(err.data, `Registration failed (${err.status})`));
  }
  if (data.flowStatus === 'ERROR') {
    throw new Error(flowError(data.error, 'Registration failed'));
  }
  return data;
}

// The registration flow asks for what the agent type's schema needs plus the redirect URI and an
// optional key, so the portal renders whatever inputs a step returns. It shows them in the order an owner
// reads them: the agent's name and description first, then where it signs in from and its key.
const INPUT_ORDER = ['name', 'modelProvider'];
const LAST_INPUTS = ['redirectUris', 'publicKey'];
function inputRank(input) {
  const first = INPUT_ORDER.indexOf(input.identifier);
  const last = LAST_INPUTS.indexOf(input.identifier);
  return first >= 0 ? first : last >= 0 ? 100 + last : 50;
}

function toStep(data) {
  return {
    executionId: data.executionId,
    challengeToken: data.challengeToken,
    inputs: [...(data.data?.inputs ?? [])].sort((a, b) => inputRank(a) - inputRank(b)),
    action: data.data?.actions?.[0]?.ref ?? '',
  };
}

const execute = (session, step, action, inputs) => flowStep(session, {
  executionId: step.executionId,
  challengeToken: step.challengeToken,
  action,
  inputs,
});

function agentFrom(data) {
  const extra = data.data?.additionalData ?? {};
  return { agentId: extra.agentId, clientId: extra.clientId, clientSecret: extra.clientSecret };
}

// startRegistration starts the portal's registration flow as the signed-in user, and returns the first step
// that asks the owner for something.
export async function startRegistration(session) {
  const data = await flowStep(session, {
    applicationId: config.applicationId,
    flowType: 'REGISTRATION',
  });
  return data.flowStatus === 'COMPLETE' ? { agent: agentFrom(data) } : { step: toStep(data) };
}

// submitRegistration sends the values for a step. It returns { agent } once the agent is created, or
// { step } when the flow asks for more, with the error that sent it back if there was one.
export async function submitRegistration(session, step, values) {
  const inputs = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== '' && v != null));
  const data = await execute(session, step, step.action, inputs);
  if (data.flowStatus === 'COMPLETE') {
    return { agent: agentFrom(data) };
  }
  return { step: toStep(data), error: data.error ? flowError(data.error) : '' };
}
