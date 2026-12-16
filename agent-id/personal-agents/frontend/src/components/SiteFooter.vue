<!-- Copyright 2026 The ThunderID Authors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup>
import { RouterLink } from 'vue-router';
import Icon from './Icon.vue';
import { guideUrl } from '../guide.js';
</script>

<template>
  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-brand">
        <RouterLink to="/" class="brand">
          <span class="brand-mark"><Icon name="shop" :size="20" /></span>
          Goodfind
        </RouterLink>
        <p class="muted">A sample shop where AI agents act for the people who own them, with ThunderID.</p>
      </div>
      <nav class="footer-links" aria-label="Footer">
        <div>
          <h2>Customers</h2>
          <RouterLink to="/">Home</RouterLink>
          <RouterLink to="/for-agents">For personal agents</RouterLink>
        </div>
        <div>
          <h2>Agents</h2>
          <a :href="guideUrl">Guide for agents</a>
        </div>
      </nav>
    </div>
    <p class="footer-note">A sample application. Not a real shop: nothing is charged and nothing ships.</p>
  </footer>
</template>
