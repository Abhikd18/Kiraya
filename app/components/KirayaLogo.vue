<script setup lang="ts">
defineProps<{ light?: boolean }>()
</script>

<template>
  <NuxtLink to="/" class="flex items-center gap-2" aria-label="Kiraya home">
    <!-- Same house-with-keyhole mark as the app icon -->
    <span class="grid size-9 place-items-center rounded-xl bg-primary-700 text-white shadow-sm">
      <svg viewBox="0 0 512 512" class="size-6" aria-hidden="true">
        <g fill="none" stroke="currentColor" stroke-width="40" stroke-linecap="round" stroke-linejoin="round">
          <path d="M128 252 256 140l128 112" />
          <path d="M164 222v138h184V222" />
          <circle cx="256" cy="268" r="34" />
          <path d="M256 302v58" />
        </g>
      </svg>
    </span>
    <span class="font-display text-[1.4rem] font-extrabold tracking-tight" :class="light ? 'text-white' : 'text-stone-900 dark:text-white'">
      Kiraya
    </span>
  </NuxtLink>
</template>
