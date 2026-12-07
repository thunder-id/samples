<!-- Copyright 2026 The ThunderID Authors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup>
import { computed, onMounted } from 'vue';
import { useAssistantNames } from '../assistants.js';
import { MAX_QUANTITY, money } from '../shop.js';
import { notifySuccess } from '../toasts.js';
import Icon from './Icon.vue';
import LoadError from './LoadError.vue';
import ProductArt from './ProductArt.vue';

const props = defineProps({
  shop: { type: Object, required: true },
  user: { type: Object, required: true },
});
const emit = defineEmits(['browse', 'ordered']);

const { state } = props.shop;
const canBuy = computed(() => props.user.permissions.includes('orders:place'));
const assistantName = useAssistantNames();
const byAssistant = computed(() => state.cart?.items.filter((item) => item.viaAgent).length ?? 0);

async function order() {
  const placed = await props.shop.placeOrder();
  if (placed) {
    notifySuccess(`Order ${placed.id} placed`, `${money(placed.total, placed.currency)}, charged to your ${placed.paidWith}.`);
    emit('ordered');
  }
}

onMounted(() => props.shop.loadCart());
</script>

<template>
  <LoadError v-if="state.errors.cart" :message="state.errors.cart" @retry="shop.loadCart()" />
  <p v-if="!state.cart && !state.errors.cart" class="muted">Loading…</p>

  <section v-else-if="state.cart && !state.cart.items.length" class="card welcome">
    <span class="welcome-icon"><Icon name="cart" :size="28" /></span>
    <h2>Your cart is empty</h2>
    <p class="muted">Add something from the shop, or ask your assistant to.</p>
    <div class="actions center">
      <button class="secondary" @click="shop.loadCart()"><Icon name="refresh" :size="16" />Refresh</button>
      <button @click="emit('browse')">Browse the shop <Icon name="arrowRight" :size="16" /></button>
    </div>
  </section>

  <div v-else-if="state.cart" class="split">
    <section class="card">
      <div class="row">
        <h2 class="card-title"><span class="title-icon"><Icon name="cart" /></span>Your cart</h2>
        <button class="secondary small" @click="shop.loadCart()"><Icon name="refresh" :size="15" />Refresh</button>
      </div>
      <table class="cart-table">
        <thead>
          <tr><th>Product</th><th>Quantity</th><th class="num">Total</th></tr>
        </thead>
        <tbody>
          <tr v-for="item in state.cart.items" :key="item.productId">
            <td>
              <span class="tx">
                <ProductArt :category="item.category" :product="item.productId" small />
                <span>
                  {{ item.name }}
                  <small class="hint">{{ money(item.price, state.cart.currency) }} each</small>
                  <span v-if="item.viaAgent" class="pill agent"><Icon name="bot" :size="13" />Added by {{ assistantName(item.viaAgent) }}</span>
                </span>
              </span>
            </td>
            <td>
              <span class="stepper">
                <button class="secondary small" :disabled="state.busy" :aria-label="`One fewer ${item.name}`"
                  @click="shop.setQuantity(item.productId, item.quantity - 1)"><Icon name="minus" :size="14" /></button>
                <span aria-live="polite">{{ item.quantity }}</span>
                <button class="secondary small" :disabled="state.busy || item.quantity >= MAX_QUANTITY" :aria-label="`One more ${item.name}`"
                  @click="shop.setQuantity(item.productId, item.quantity + 1)"><Icon name="plus" :size="14" /></button>
              </span>
              <button class="link danger-text" :disabled="state.busy" @click="shop.setQuantity(item.productId, 0)">Remove</button>
            </td>
            <td class="num amount-cell">{{ money(item.lineTotal, state.cart.currency) }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="card">
      <h2 class="card-title"><span class="title-icon"><Icon name="package" /></span>Order summary</h2>
      <dl class="totals">
        <dt>Items</dt>
        <dd>{{ state.cart.itemCount }}</dd>
        <dt>Shipping</dt>
        <dd>Free</dd>
        <dt>Total</dt>
        <dd>{{ money(state.cart.total, state.cart.currency) }}</dd>
      </dl>
      <p v-if="byAssistant" class="hint">Your assistant added {{ byAssistant === 1 ? 'one of these' : `${byAssistant} of these` }}. Check them before you order.</p>
      <p v-if="!canBuy" class="muted">Your session does not hold <code>orders:place</code>, so the shop will refuse the order.</p>
      <button class="large wide-button" :disabled="state.busy" @click="order">Place order</button>
      <p class="hint">Charged to your saved card. This is a sample: nothing is charged and nothing ships.</p>
    </section>
  </div>
</template>
