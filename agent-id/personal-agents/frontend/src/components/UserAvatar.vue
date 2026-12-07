<!-- Copyright 2026 The ThunderID Authors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup>
import { computed } from 'vue';

// A person's initials in a circle.
const props = defineProps({
  name: { type: String, default: '' },
  large: { type: Boolean, default: false },
});

const initials = computed(() => props.name.split(/[\s._@-]+/).filter(Boolean).slice(0, 2)
  .map((part) => part[0].toUpperCase()).join('') || '?');
</script>

<template>
  <span :class="['avatar', { large }]" aria-hidden="true">{{ initials }}</span>
</template>
