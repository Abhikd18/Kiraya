<script setup lang="ts">
// Chandigarh's plan: a grid of numbered rectangular sectors, numbered row by row in a zig-zag
// (and there's no Sector 13). Drawn faintly behind the home page hero and the owner banner.
const COLS = 16
const ROWS = 6
const W = 112
const H = 158
const GAP = 18

const blocks = computed(() => {
  const out: { x: number, y: number, n: number }[] = []
  let n = 7
  for (let r = 0; r < ROWS; r++) {
    const row: number[] = []
    for (let c = 0; c < COLS; c++) {
      if (n === 13) n++
      row.push(n++)
    }
    if (r % 2) row.reverse()
    row.forEach((num, c) => out.push({ x: c * (W + GAP), y: r * (H + GAP), n: num }))
  }
  return out
})
const width = COLS * (W + GAP) - GAP
const height = ROWS * (H + GAP) - GAP
</script>

<template>
  <svg
    :viewBox="`-9 -9 ${width + 18} ${height + 18}`"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    focusable="false"
    class="pointer-events-none select-none"
  >
    <g v-for="b in blocks" :key="b.n">
      <rect :x="b.x" :y="b.y" :width="W" :height="H" rx="6" fill="none" stroke="currentColor" stroke-width="1.5" />
      <text :x="b.x + 12" :y="b.y + 26" fill="currentColor" font-size="15" font-weight="600" font-family="inherit">{{ b.n }}</text>
    </g>
  </svg>
</template>
