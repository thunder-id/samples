<!-- Copyright 2026 The ThunderID Authors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup>
import { computed } from 'vue';
import UserAvatar from './UserAvatar.vue';

const props = defineProps({ user: { type: Object, required: true } });

const name = computed(() => [props.user.givenName, props.user.familyName].filter(Boolean).join(' '));
</script>

<template>
  <section class="card">
    <div class="identity">
      <UserAvatar :name="name || user.username || ''" large />
      <div>
        <h2>{{ name || user.username }}</h2>
        <p class="muted">{{ user.email ?? 'No email' }}</p>
      </div>
    </div>
    <dl class="details">
      <dt>Name</dt>
      <dd>{{ name || 'Not set' }}</dd>
      <dt>Username</dt>
      <dd>{{ user.username ?? 'Not set' }}</dd>
      <dt>Email</dt>
      <dd>{{ user.email ?? 'Not set' }}</dd>
      <dt>User ID</dt>
      <dd><code>{{ user.id }}</code></dd>
      <dt>Shop permissions</dt>
      <dd>
        <span v-for="p in user.permissions" :key="p" class="pill">{{ p }}</span>
        <span v-if="!user.permissions.length" class="muted">none</span>
      </dd>
    </dl>
  </section>
</template>
