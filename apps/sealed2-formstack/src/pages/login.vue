<script setup lang="ts">
const email = ref('');
const password = ref('');
const error = ref('');
async function submit() {
  try {
    await $fetch('/api/auth/login', { method: 'POST', body: { email: email.value, password: password.value } });
    await navigateTo('/dashboard');
  } catch {
    error.value = 'Invalid email or password';
  }
}
</script>

<template>
  <form @submit.prevent="submit">
    <h1>Sign in to Formstack</h1>
    <input v-model="email" name="email" type="email" placeholder="Email" />
    <input v-model="password" name="password" type="password" placeholder="Password" />
    <p>{{ error }}</p>
    <button>Sign in</button>
  </form>
</template>
