<script setup lang="ts">
const route = useRoute();
const id = route.params.id as string;
const { data, error } = await useFetch(`/api/public/forms/${id}`);
if (error.value) throw createError({ statusCode: 404, fatal: true });
const values = reactive<Record<string, string>>({});
async function submit() {
  await $fetch(`/api/public/forms/${id}/submit`, { method: 'POST', body: values });
  await navigateTo(`/f/${id}/thanks`, { external: true });
}
</script>

<template>
  <form v-if="data" @submit.prevent="submit">
    <h1>{{ data.form.title }}</h1>
    <p>{{ data.form.description }}</p>
    <label v-for="f in data.form.fields" :key="f.name">
      {{ f.label }}
      <textarea v-if="f.type === 'textarea'" v-model="values[f.name]" :required="f.required" />
      <input v-else v-model="values[f.name]" :type="f.type" :required="f.required" />
    </label>
    <button>Send</button>
  </form>
</template>
