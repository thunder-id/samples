<!-- Copyright 2026 The ThunderID Authors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup>
import Icon from './Icon.vue';

// Why a tab's data could not be read, where the data would be, with a button that reads it again.
defineProps({
  message: { type: String, required: true },
});
const emit = defineEmits(['retry']);
</script>

<template>
  <div class="load-error" role="alert">
    <p class="error">{{ message }}</p>
    <button class="secondary small" @click="emit('retry')"><Icon name="refresh" :size="15" />Try again</button>
  </div>
</template>
