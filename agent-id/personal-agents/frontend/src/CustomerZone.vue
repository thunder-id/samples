<!-- Copyright 2026 The ThunderID Authors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup>
import { ThunderIDProvider } from '@thunderid/vue';
import CustomerShell from './CustomerShell.vue';
import { config } from './config.js';

// Customers sign in with the redirect flow. The resource ties the access token to the shop API.
const signInOptions = { resource: config.shopResource };
</script>

<template>
  <ThunderIDProvider
    :client-id="config.clientId"
    :base-url="config.thunderidUrl"
    :scopes="config.scopes"
    :sign-in-options="signInOptions"
  >
    <CustomerShell />
  </ThunderIDProvider>
</template>
