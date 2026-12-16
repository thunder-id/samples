<!-- Copyright 2026 The ThunderID Authors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup>
import { computed, onMounted, ref } from 'vue';
import { MAX_QUANTITY, money } from '../shop.js';
import { notifySuccess } from '../toasts.js';
import Icon from './Icon.vue';
import LoadError from './LoadError.vue';
import ProductArt from './ProductArt.vue';

const props = defineProps({
  shop: { type: Object, required: true },
});
const emit = defineEmits(['open-cart']);

const { state } = props.shop;
const search = ref('');
const category = ref('');

// The catalog is small, so the page filters it as the customer types. Agents search it through the shop API.
const shown = computed(() => {
  const text = search.value.trim().toLowerCase();
  return state.products
    .filter((product) => !category.value || product.category === category.value)
    .filter((product) => !text || [product.name, product.category, product.description]
      .some((field) => field.toLowerCase().includes(text)));
});
const countIn = (name) => state.products.filter((product) => product.category === name).length;
const inCart = (productId) => state.cart?.items.find((item) => item.productId === productId)?.quantity ?? 0;
const byAssistants = computed(() => (state.orders ?? []).filter((order) => order.viaAgent).length);

async function add(product) {
  if (await props.shop.add(product.id)) {
    notifySuccess(`Added ${product.name} to your cart`);
  }
}

onMounted(() => {
  props.shop.loadProducts();
  props.shop.loadCart();
  props.shop.loadOrders();
});
</script>

<template>
  <section class="summary-card">
    <div>
      <p class="summary-label"><Icon name="cart" :size="16" />Your cart</p>
      <p class="amount">{{ state.cart ? money(state.cart.total, state.cart.currency) : '…' }}</p>
    </div>
    <button class="on-dark small" @click="emit('open-cart')"><Icon name="cart" :size="15" />View cart</button>
    <div class="summary-stats">
      <div><strong>{{ state.cart?.itemCount ?? 0 }}</strong><span>Items in your cart</span></div>
      <div><strong>{{ state.orders?.length ?? 0 }}</strong><span>Orders</span></div>
      <div><strong>{{ byAssistants }}</strong><span>Placed by your assistants</span></div>
    </div>
  </section>

  <section class="card">
    <div class="catalog-tools">
      <label class="search">
        <Icon name="search" :size="18" />
        <input v-model="search" type="search" placeholder="Search products" aria-label="Search products" />
      </label>
      <div class="filters" role="group" aria-label="Category">
        <button :class="['pill-button', { active: !category }]" :aria-pressed="!category" @click="category = ''">
          All <span class="count">{{ state.products.length }}</span>
        </button>
        <button
          v-for="name in state.categories"
          :key="name"
          :class="['pill-button', { active: category === name }]"
          :aria-pressed="category === name"
          @click="category = name"
        >{{ name }} <span class="count">{{ countIn(name) }}</span></button>
      </div>
    </div>

    <LoadError v-if="state.errors.products" :message="state.errors.products" @retry="shop.loadProducts()" />
    <p v-else-if="!state.products.length" class="muted">Loading…</p>
    <p v-else-if="!shown.length" class="muted">No products match your search.</p>
    <ul class="products">
      <li v-for="product in shown" :key="product.id" class="product">
        <ProductArt :category="product.category" :product="product.id" />
        <div class="product-body">
          <p class="product-category">{{ product.category }}</p>
          <h3>{{ product.name }}</h3>
          <p class="muted">{{ product.description }}</p>
        </div>
        <div class="product-foot">
          <strong>{{ money(product.price, product.currency) }}</strong>
          <div v-if="inCart(product.id)" class="stepper" role="group" :aria-label="`${product.name} in your cart`">
            <button class="secondary small" :disabled="state.busy" :aria-label="`One less ${product.name}`"
              @click="shop.setQuantity(product.id, inCart(product.id) - 1)"><Icon name="minus" :size="14" /></button>
            <span>{{ inCart(product.id) }}</span>
            <button class="secondary small" :disabled="state.busy || inCart(product.id) >= MAX_QUANTITY"
              :aria-label="`One more ${product.name}`"
              @click="shop.setQuantity(product.id, inCart(product.id) + 1)"><Icon name="plus" :size="14" /></button>
          </div>
          <button v-else class="secondary small add" :disabled="state.busy" @click="add(product)">
            <Icon name="plus" :size="15" />Add to cart
          </button>
        </div>
      </li>
    </ul>
  </section>
</template>
