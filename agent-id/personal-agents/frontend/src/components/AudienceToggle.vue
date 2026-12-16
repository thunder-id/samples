<!-- Copyright 2026 The ThunderID Authors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup>
import { RouterLink } from 'vue-router';
</script>

<!-- Switches between the customer site and the For personal agents page, which shows the shop's guide for
     personal agents. The link of the page that is open is marked as the current page. -->
<template>
  <nav class="audience-toggle" aria-label="Choose a view">
    <RouterLink to="/">For humans</RouterLink>
    <RouterLink to="/for-agents">For personal agents</RouterLink>
  </nav>
</template>
