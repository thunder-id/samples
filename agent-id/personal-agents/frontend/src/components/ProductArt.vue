<!-- Copyright 2026 The ThunderID Authors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup>
import Icon from './Icon.vue';
import { CATEGORY_ICONS, PRODUCT_ICONS } from '../shop.js';

// A product's picture: its icon on its category's colour. The sample has no product photos.
defineProps({
  category: { type: String, required: true },
  product: { type: String, default: '' },
  small: { type: Boolean, default: false },
});
</script>

<template>
  <span :class="['product-art', `art-${category.toLowerCase()}`, { small }]" aria-hidden="true">
    <Icon :name="PRODUCT_ICONS[product] ?? CATEGORY_ICONS[category] ?? 'shop'" :size="small ? 16 : 52" />
  </span>
</template>
