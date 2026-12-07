// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

import { createRouter, createWebHistory } from 'vue-router';
import CustomerHome from './CustomerHome.vue';
import CustomerZone from './CustomerZone.vue';
import ForAgents from './ForAgents.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      // The For personal agents page shares the customer's session, so the header shows who is signed in.
      path: '/',
      component: CustomerZone,
      children: [
        { path: '', component: CustomerHome },
        { path: 'for-agents', component: ForAgents },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});
