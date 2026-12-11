<!-- Copyright 2026 The ThunderID Authors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup>
import { RouterLink } from 'vue-router';
import Icon from './Icon.vue';

// The shop's header: its name, and what the page puts at the end.
</script>

<template>
  <header class="site-header">
    <div class="header-start">
      <RouterLink to="/" class="brand">
        <span class="brand-mark"><Icon name="shop" :size="20" /></span>
        Goodfind
      </RouterLink>
    </div>
    <div class="header-end"><slot /></div>
  </header>
</template>
