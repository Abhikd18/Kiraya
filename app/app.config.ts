export default defineAppConfig({
  ui: {
    colors: {
      // Kiraya's brand colour. Any Tailwind colour name works (teal, indigo, blue, emerald...).
      // If you change it, also replace #0f766e (teal-700) in nuxt.config.ts, app/app.vue, public/manifest.webmanifest,
      // public/icons/*.svg and supabase/schema.sql, and re-create the PNG icons and public/og-image.png.
      primary: 'teal',
      neutral: 'stone'
    },
    button: {
      // Solid buttons get darker on hover (the default fades them, making white text hard to read)
      compoundVariants: [{
        color: 'primary' as const,
        variant: 'solid' as const,
        class: 'hover:bg-(--ui-color-primary-800) active:bg-(--ui-color-primary-900) dark:hover:bg-(--ui-color-primary-300) dark:active:bg-(--ui-color-primary-200)'
      }]
    }
  }
})
