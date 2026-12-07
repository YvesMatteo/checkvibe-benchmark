<script setup lang="ts">
import { loadStripe } from '@stripe/stripe-js';

const route = useRoute();
const id = route.params.id as string;
const headers = useRequestHeaders(['cookie']);
const { data: form, error } = await useFetch(`/api/forms/${id}`, { headers });
if (error.value) throw createError({ statusCode: error.value.statusCode ?? 404, fatal: true });
const { data: responses } = await useFetch(`/api/forms/${id}/responses`, { headers, server: false });
const { data: deliveries } = await useFetch('/api/webhooks/deliveries', { query: { formId: id }, server: false });

async function star(submissionId: number, starred: boolean) {
  await $fetch('/api/submissions/star', { method: 'PUT', body: { submissionId, starred } });
}

async function upgrade() {
  const stripe = await loadStripe(useRuntimeConfig().public.stripeKey);
  await stripe?.redirectToCheckout({ lineItems: [{ price: 'price_formstack_pro', quantity: 1 }], mode: 'subscription', successUrl: location.href, cancelUrl: location.href });
}
</script>

<template>
  <main v-if="form">
    <h1>{{ form.form.title }}</h1>
    <table>
      <tr v-for="s in responses?.submissions" :key="s.id">
        <td>{{ s.data }}</td>
        <td><button @click="star(s.id, !s.starred)">{{ s.starred ? '★' : '☆' }}</button></td>
      </tr>
    </table>
    <h2>Webhook deliveries</h2>
    <ul><li v-for="d in deliveries?.deliveries" :key="d.id">{{ d.url }} {{ d.status }}</li></ul>
    <img :src="`/api/utils/favicon?url=${encodeURIComponent(form.form.redirectUrl ?? '')}`" alt="" />
    <button @click="upgrade">Upgrade to Pro</button>
  </main>
</template>
