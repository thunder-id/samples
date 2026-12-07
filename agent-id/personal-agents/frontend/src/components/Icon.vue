<!-- Copyright 2026 The ThunderID Authors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup>
// A small stroke icon that takes the current text colour. Decorative, so screen readers skip it.
defineProps({
  name: { type: String, required: true },
  size: { type: Number, default: 18 },
});

const PATHS = {
  arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6" />',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6" />',
  backpack: '<path d="M7 9.5a5 5 0 0 1 10 0v10A1.5 1.5 0 0 1 15.5 21h-7A1.5 1.5 0 0 1 7 19.5v-10ZM10 4.8V3.5h4v1.3M9.5 14h5v3.5h-5V14Z" />',
  beans: '<path d="M7.5 3h9l1.5 4v12.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5V7l1.5-4ZM6 7h12" /><ellipse cx="12" cy="14" rx="2.6" ry="3.6" /><path d="M12 10.6c.9 1.4.9 5.4 0 6.8" />',
  bird: '<path d="M15.5 7.5h.01M4 19c5 0 9.5-2.5 11-7.5l4.5-2-2-2.5a4 4 0 0 0-7 1.5L8.5 13.5M11 18.5v2.5M14 17v3" />',
  blanket: '<path d="M4 6.5h13.5a2.5 2.5 0 0 1 0 5H4M4 11.5h13.5a2.5 2.5 0 0 1 0 5H4M4 16.5h13.5a2.5 2.5 0 0 1 0 5H4V6.5" />',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5ZM4 19a2 2 0 0 1 2-2h13" />',
  bookOpen: '<path d="M12 7.5V20M3 5h5a4 4 0 0 1 4 3.5A4 4 0 0 1 16 5h5v13h-5a4 4 0 0 0-4 2 4 4 0 0 0-4-2H3V5Z" />',
  bot: '<rect x="4" y="8" width="16" height="12" rx="3" /><path d="M12 4.5V8M9 13.5h.01M15 13.5h.01M9.5 16.5h5" /><circle cx="12" cy="3.5" r="1" />',
  bottle: '<path d="M10 2.5h4M10.5 2.5v3L9 8v12a1.5 1.5 0 0 0 1.5 1.5h3A1.5 1.5 0 0 0 15 20V8l-1.5-2.5v-3M9 12h6" />',
  candle: '<rect x="7" y="10" width="10" height="11" rx="2" /><path d="M12 10V7.8M12 2.5c1.6 1.7 1.6 3.6 0 4.8-1.6-1.2-1.6-3.1 0-4.8Z" />',
  cart: '<circle cx="9.5" cy="19.5" r="1.5" /><circle cx="17" cy="19.5" r="1.5" /><path d="M2.5 3.5h2.7l2.4 11.5h10.5l2-8.5H6.3" />',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5" />',
  cup: '<path d="M4.5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9ZM15.5 10.5H17a2.5 2.5 0 0 1 0 5h-1.6M8 3.5v2.5M11.5 3.5v2.5" />',
  headphones: '<path d="M4 16v-4a8 8 0 0 1 16 0v4" /><rect x="3" y="14" width="4.5" height="6.5" rx="1.5" /><rect x="16.5" y="14" width="4.5" height="6.5" rx="1.5" />',
  home: '<path d="M3 11 12 4l9 7M5.5 9.5V20h5v-6h3v6h5V9.5" />',
  kettle: '<path d="M5.5 11h11l1 9.5h-13l1-9.5ZM8 11V9.5a3 3 0 0 1 6 0V11M16.8 14c2 0 3.2-2 3.7-5M10 6.5V4.5h2" />',
  lamp: '<path d="M5 21h9M9.5 21v-6l-3.5-4 4.5-4.5M10.5 6.5l6-2.5 3 3-2.5 6-6.5-6.5Z" />',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />',
  minus: '<path d="M6 12h12" />',
  mountain: '<path d="M2.5 19.5 9 8l4.2 7.2 2.3-3.7 6 8H2.5ZM7.2 11.2 9 13l1.8-1.6" />',
  package: '<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9L12 3ZM4 7.5l8 4.5 8-4.5M12 12v9M8 5.3l8 4.5" />',
  plus: '<path d="M12 6v12M6 12h12" />',
  refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4" />',
  search: '<circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.4-4.4" />',
  shield: '<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3ZM9 12l2 2 4-4" />',
  shop: '<path d="M5 8h14l-1.2 12.5H6.2L5 8ZM9 10.5V7a3 3 0 0 1 6 0v3.5" />',
  signOut: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4" />',
  socks: '<path d="M8 3h6v9.5l3.6 3.6a2.6 2.6 0 0 1-3.7 3.7L9 15a3.4 3.4 0 0 1-1-2.4V3ZM8 6.5h6" />',
  sparkles: '<path d="M11 3l1.7 4.6L17.3 9.3l-4.6 1.7L11 15.6l-1.7-4.6-4.6-1.7 4.6-1.7L11 3ZM18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />',
  speaker: '<rect x="6" y="2.5" width="12" height="19" rx="2.5" /><circle cx="12" cy="14.5" r="3.5" /><path d="M12 7h.01" />',
  user: '<circle cx="12" cy="8" r="4" /><path d="M4.5 20c1-3.8 3.9-5.8 7.5-5.8s6.5 2 7.5 5.8" />',
  users: '<circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16.5 4.8a3.2 3.2 0 0 1 0 6.4M18 14.6c1.9.5 3.1 2.3 3.5 5.4" />',
};
</script>

<template>
  <svg
    class="icon"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    v-html="PATHS[name]"
  />
</template>
