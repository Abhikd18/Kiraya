<script setup lang="ts">
const props = defineProps<{ initialQ?: string, initialCity?: string, initialType?: string }>()

const q = ref(props.initialQ ?? '')
const city = ref(props.initialCity ?? '')
const type = ref(props.initialType ?? '')

const cityItems = [{ label: 'All Tricity', value: 'all' }, ...CITIES.map(c => ({ label: c, value: c }))]
const typeItems = [{ label: 'Any type', value: 'all' }, ...PROPERTY_TYPES.map(t => ({ label: t.label, value: t.value }))]

const cityModel = computed({
  get: () => city.value || 'all',
  set: (v: string) => { city.value = v === 'all' ? '' : v }
})
const typeModel = computed({
  get: () => type.value || 'all',
  set: (v: string) => { type.value = v === 'all' ? '' : v }
})

function submit() {
  const query: Record<string, string> = {}
  if (q.value.trim()) query.q = q.value.trim()
  if (city.value) query.city = city.value
  if (type.value) query.type = type.value
  navigateTo({ path: '/rent', query })
}
</script>

<template>
  <!-- Sits inside the white search card on the home page -->
  <form class="grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_160px_170px_auto]" @submit.prevent="submit">
    <UInput
      v-model="q"
      icon="i-lucide-search"
      size="xl"
      variant="soft"
      placeholder="Sector, area, college or landmark…"
      class="w-full sm:col-span-2 lg:col-span-1"
    />
    <USelect v-model="cityModel" :items="cityItems" size="xl" variant="soft" class="w-full" />
    <USelect v-model="typeModel" :items="typeItems" size="xl" variant="soft" class="w-full" />
    <UButton type="submit" size="xl" icon="i-lucide-search" class="justify-center px-6 font-semibold sm:col-span-2 lg:col-span-1">
      Search
    </UButton>
  </form>
</template>
