// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

// Goodfind's API. The catalog is public; the cart and orders need a ThunderID access token for the shop API, with
// the permission each route names:
//   GET  /api/products[?search=&category=]                the catalog
//   GET  /api/cart                         cart:manage    the cart
//   POST /api/cart/items                   cart:manage    add a product: { productId, quantity }
//   PUT  /api/cart/items/<productId>       cart:manage    set its quantity: { quantity }, 0 takes it out
//   GET  /api/orders                       orders:view    the order history
//   POST /api/orders                       orders:place   order everything in the cart, charged to the saved card
// It also serves the shop's guide for personal agents, which an owner points their agent to, and the agent toolkit
// and its settings, which the guide has the agent download:
//   GET  /agent.txt, GET /agent/shop-agent.mjs, GET /agent/config.json
// A token issued to a personal agent carries the owner as sub and the agent as act.sub, so the shop
// knows the owner's account is being used through an agent, and marks what the agent put in the cart and ordered.
import { readFileSync } from 'node:fs';
import http from 'node:http';
import {
  ApiError, PERMISSION_MANAGE_CART, PERMISSION_PLACE_ORDERS, PERMISSION_VIEW_ORDERS, requirePermission, verifyToken,
} from './auth.mjs';
import { CATEGORIES, findProducts } from './catalog.mjs';
import { config } from './config.mjs';
import { addToCart, cartFor, ordersFor, placeOrder, setCartQuantity } from './store.mjs';

const port = Number(new URL(config.shopApiUrl).port || 80);

// The toolkit's settings: where ThunderID and the shop are, the shop API's resource identifier, the
// application whose registration flow the toolkit runs, and the port it serves its sign-in callback on. The
// toolkit calls the shop API through the portal, the shop's website, so only the portal needs to be reachable.
const agentConfig = JSON.stringify({
  thunderidUrl: config.thunderidUrl,
  shopUrl: config.portalUrl,
  shopResource: config.audience,
  registrationAppId: config.registrationAppId,
  agentPort: config.agentPort,
}, null, 2);

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
  res.end(JSON.stringify(body));
}

// bearerChallenge is the WWW-Authenticate header a resource server sends with a 401 or 403 (RFC 6750,
// section 3). A request without a token gets the bare challenge; otherwise it names what went wrong. RFC 6750
// allows no quote or backslash in the description.
function bearerChallenge(req, err) {
  if (!(req.headers.authorization ?? '').startsWith('Bearer ')) {
    return 'Bearer';
  }
  return `Bearer error="${err.code}", error_description="${err.message.replace(/["\\]/g, '')}"`;
}

function readJSON(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new ApiError(400, 'invalid_request', 'body is not JSON'));
      }
    });
    req.on('error', reject);
  });
}

async function authenticate(req) {
  const header = req.headers.authorization ?? '';
  if (!header.startsWith('Bearer ')) {
    throw new ApiError(401, 'invalid_token', 'a bearer token is required');
  }
  return verifyToken(header.slice('Bearer '.length));
}

function callerSummary(caller) {
  return { userId: caller.userId, agentId: caller.agentId, permissions: caller.permissions };
}

// authorize checks the request's token, and that it holds the permission, and returns the caller.
async function authorize(req, permission) {
  const caller = await authenticate(req);
  requirePermission(caller, permission);
  return caller;
}

// answer makes the response from what the store returns: the result, or the store's reason for refusing.
function answer(caller, result) {
  if (result.error) {
    throw new ApiError(400, 'invalid_request', result.error);
  }
  return { status: 200, body: { caller: callerSummary(caller), ...result } };
}

function required(value, name) {
  if (typeof value !== 'string' || !value) {
    throw new ApiError(400, 'invalid_request', `${name} is required`);
  }
  return value;
}

// count reads a quantity: a whole number, at least min.
function count(value, min) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min) {
    throw new ApiError(400, 'invalid_request', `quantity must be a whole number of at least ${min}`);
  }
  return number;
}

// agentGuide is the shop's guide for personal agents: how to set up the toolkit, register, get access, and work
// with the shop, with the shop's website filled in.
function agentGuide() {
  return readFileSync(new URL('./agent-guide.txt', import.meta.url), 'utf8').replaceAll('{{site}}', config.portalUrl);
}

const agentFiles = {
  '/agent/shop-agent.mjs': { file: new URL('./agent/shop-agent.mjs', import.meta.url), type: 'text/javascript' },
};

const routes = {
  'GET /api/health': async () => ({ status: 200, body: { status: 'ok' } }),

  // The catalog is public: browsing needs no sign-in.
  'GET /api/products': async (req, { query }) => ({
    status: 200,
    body: {
      categories: CATEGORIES,
      products: findProducts({ search: query.get('search') ?? undefined, category: query.get('category') ?? undefined }),
    },
  }),

  'GET /api/cart': async (req) => {
    const caller = await authorize(req, PERMISSION_MANAGE_CART);
    return answer(caller, cartFor(caller.userId));
  },

  'POST /api/cart/items': async (req) => {
    const caller = await authorize(req, PERMISSION_MANAGE_CART);
    const { productId, quantity = 1 } = await readJSON(req);
    return answer(caller, addToCart(caller.userId, {
      productId: required(productId, 'productId'),
      quantity: count(quantity, 1),
      agentId: caller.agentId,
    }));
  },

  'PUT /api/cart/items/:productId': async (req, { productId }) => {
    const caller = await authorize(req, PERMISSION_MANAGE_CART);
    const { quantity } = await readJSON(req);
    return answer(caller, setCartQuantity(caller.userId, { productId, quantity: count(quantity, 0), agentId: caller.agentId }));
  },

  'GET /api/orders': async (req) => {
    const caller = await authorize(req, PERMISSION_VIEW_ORDERS);
    return answer(caller, ordersFor(caller.userId));
  },

  'POST /api/orders': async (req) => {
    const caller = await authorize(req, PERMISSION_PLACE_ORDERS);
    return answer(caller, placeOrder(caller.userId, { agentId: caller.agentId }));
  },
};

// routeFor finds the route for a request, and the product ID in a cart item's path.
function routeFor(method, path) {
  const item = path.match(/^\/api\/cart\/items\/([^/]+)$/);
  if (item) {
    return { route: routes[`${method} /api/cart/items/:productId`], params: { productId: item[1] } };
  }
  return { route: routes[`${method} ${path}`], params: {} };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const path = url.pathname;
  if (req.method === 'GET' && path === '/agent.txt') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(agentGuide());
    return;
  }
  if (req.method === 'GET' && path === '/agent/config.json') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(agentConfig);
    return;
  }
  const agentFile = req.method === 'GET' && agentFiles[path];
  if (agentFile) {
    res.writeHead(200, { 'Content-Type': `${agentFile.type}; charset=utf-8` });
    res.end(readFileSync(agentFile.file));
    return;
  }
  const { route, params } = routeFor(req.method, path);
  if (!route) {
    send(res, 404, { error: 'not_found' });
    return;
  }
  try {
    const { status, body } = await route(req, { ...params, query: url.searchParams });
    send(res, status, body);
  } catch (err) {
    if (err instanceof ApiError) {
      console.log(`${req.method} ${path} -> ${err.status} ${err.code}: ${err.message}`);
      const headers = [401, 403].includes(err.status) ? { 'WWW-Authenticate': bearerChallenge(req, err) } : {};
      send(res, err.status, { error: err.code, error_description: err.message }, headers);
      return;
    }
    console.error(err);
    send(res, 500, { error: 'server_error', error_description: 'the shop could not complete the request' });
  }
});

// The shop API stays on this computer: the portal's dev server proxies the browser's and agents' calls to it.
server.listen(port, 'localhost', () => {
  console.log(`Goodfind API listening on ${config.shopApiUrl}`);
});
