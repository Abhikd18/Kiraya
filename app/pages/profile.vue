<script setup lang="ts">
import type { UserRole } from '~/composables/useAuth'

useSeoMeta({ title: 'My profile | Kiraya', robots: 'noindex' })

const { user, ready, isAdmin, init, updateProfile, changePassword, signOut } = useAuth()
const hasBackend = useHasBackend()
const toast = useToast()

// ---- Password (set the first time, or change) ----
const pw = reactive({ next: '', confirm: '' })
const showPw = ref(false)
const savingPw = ref(false)
const pwRules = computed(() => [
  { ok: pw.next.length >= 8, text: 'At least 8 characters' },
  { ok: /[A-Za-z]/.test(pw.next) && /\d/.test(pw.next), text: 'Letters and numbers' },
  { ok: !!pw.next && pw.next === pw.confirm, text: 'Both boxes match' }
])
const pwValid = computed(() => pwRules.value.every(r => r.ok))

async function savePassword() {
  if (!pwValid.value) {
    toast.add({ title: 'Check the password rules below the boxes', color: 'warning' })
    return
  }
  savingPw.value = true
  try {
    await changePassword(pw.next)
    pw.next = ''
    pw.confirm = ''
    toast.add({ title: 'Password saved', description: 'You can now log in with your email and this password.', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Could not save the password', description: (e as Error).message, color: 'error' })
  } finally {
    savingPw.value = false
  }
}

const form = reactive({ name: '', phone: '', role: '' as UserRole | '', city: '' })
const saving = ref(false)

function fill() {
  if (!user.value) return
  form.name = user.value.name || ''
  form.phone = user.value.phone || ''
  form.role = user.value.role || ''
  form.city = user.value.city || ''
}

onMounted(async () => {
  await init()
  if (!user.value) {
    navigateTo({ path: '/login', query: { next: '/profile' } })
    return
  }
  fill()
})
// The saved profile can arrive a moment after login; fill the form if the user hasn't typed yet
watch(user, (u, old) => {
  if (u && (!old || (!form.role && !form.city && form.name === old.name))) fill()
})

const ALL = 'none'
const cityItems = [{ label: 'Not set', value: ALL }, ...CITIES.map(c => ({ label: c, value: c }))]
const cityModel = computed({
  get: () => form.city || ALL,
  set: (v: string) => { form.city = v === ALL ? '' : v }
})

const phoneOk = computed(() => !form.phone || /^[6-9]\d{9}$/.test(form.phone.replace(/\D/g, '').slice(-10)))

async function save() {
  if (form.name.trim().length < 2) {
    toast.add({ title: 'Enter your name', color: 'warning' })
    return
  }
  if (!phoneOk.value) {
    toast.add({ title: 'Enter a valid 10-digit mobile number, or leave it empty', color: 'warning' })
    return
  }
  saving.value = true
  try {
    await updateProfile({ ...form })
    toast.add({ title: 'Profile saved', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Could not save your profile', description: (e as Error).message, color: 'error' })
  } finally {
    saving.value = false
  }
}

async function logout() {
  await signOut()
  await navigateTo('/')
}
</script>

<template>
  <div class="mx-auto max-w-2xl px-4 py-8">
    <div v-if="!ready || !user" class="py-20 text-center text-stone-500">Loading…</div>

    <template v-else>
      <div class="mb-6 flex items-center gap-4">
        <span class="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary-100 text-xl font-bold text-primary-700 dark:bg-primary-950 dark:text-primary-300">
          {{ (form.name || user.name || '?').charAt(0).toUpperCase() }}
        </span>
        <div class="min-w-0">
          <h1 class="truncate text-2xl font-bold">My profile</h1>
          <p class="flex flex-wrap items-center gap-2 text-stone-500">
            <span class="truncate">{{ user.email || 'Demo account' }}</span>
            <UBadge v-if="isAdmin" color="primary" variant="soft" icon="i-lucide-shield-check" label="Super admin" />
          </p>
        </div>
      </div>

      <form class="space-y-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-8 dark:border-stone-800 dark:bg-stone-900" @submit.prevent="save">
        <div class="grid gap-4 sm:grid-cols-2">
          <UFormField label="Your name" required>
            <UInput v-model="form.name" :maxlength="80" autocomplete="name" class="w-full" />
          </UFormField>
          <UFormField label="Mobile number" hint="Optional" :error="phoneOk ? undefined : 'Enter a 10-digit mobile number'">
            <UInput v-model="form.phone" type="tel" placeholder="10-digit mobile" :maxlength="13" autocomplete="tel" class="w-full" />
          </UFormField>
          <UFormField label="Login email" hint="Can't be changed here" class="sm:col-span-2">
            <!-- Plain text (not a disabled box) so a long email wraps instead of being cut off -->
            <p class="break-all rounded-md bg-stone-100 px-3 py-2 text-sm text-stone-600 dark:bg-stone-800 dark:text-stone-300">{{ user.email || '—' }}</p>
          </UFormField>
        </div>
        <p class="-mt-2 text-xs text-stone-500">
          Your mobile number is filled in for you when you post a property. It's only shown on listings you post, and only to logged-in users.
        </p>

        <div>
          <p class="mb-2 text-sm font-medium">I am a…</p>
          <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <button
              v-for="r in USER_ROLES"
              :key="r.value"
              type="button"
              class="flex flex-col items-center gap-1 rounded-xl border-2 p-3 text-center text-sm font-medium transition"
              :class="form.role === r.value ? 'border-primary-500 bg-primary-50 text-primary-800 dark:bg-primary-950/40 dark:text-primary-200' : 'border-stone-200 hover:border-stone-300 dark:border-stone-700'"
              :aria-pressed="form.role === r.value"
              @click="form.role = form.role === r.value ? '' : r.value"
            >
              <UIcon :name="r.icon" class="size-6" />
              {{ r.label }}
              <span class="text-[11px] font-normal text-stone-500">{{ r.hint }}</span>
            </button>
          </div>
        </div>

        <UFormField label="City" hint="Where you live or are looking">
          <USelect v-model="cityModel" :items="cityItems" class="w-full sm:w-64" />
        </UFormField>

        <div class="flex flex-wrap justify-between gap-3 border-t border-stone-200 pt-5 dark:border-stone-800">
          <UButton type="submit" icon="i-lucide-save" :loading="saving">Save profile</UButton>
          <div class="flex gap-2">
            <UButton to="/dashboard" color="neutral" variant="outline" icon="i-lucide-house">My listings</UButton>
            <UButton color="neutral" variant="ghost" icon="i-lucide-log-out" @click="logout">Log out</UButton>
          </div>
        </div>
      </form>

      <!-- Password -->
      <form
        v-if="hasBackend"
        class="mt-6 space-y-4 rounded-2xl border border-stone-200 bg-white p-5 sm:p-8 dark:border-stone-800 dark:bg-stone-900"
        @submit.prevent="savePassword"
      >
        <div>
          <h2 class="flex items-center gap-2 text-lg font-semibold"><UIcon name="i-lucide-lock" class="size-5 text-primary" /> Password</h2>
          <p class="text-sm text-stone-500">
            Set a password to log in with your email and password, or change the one you have.
            Forgot it? Log in with Google or an email link and set a new one here.
          </p>
        </div>
        <!-- Lets password managers know which account this password belongs to -->
        <input type="email" :value="user.email" autocomplete="username" class="hidden" readonly tabindex="-1" aria-hidden="true">
        <div class="grid gap-4 sm:grid-cols-2">
          <UFormField label="New password">
            <UInput v-model="pw.next" :type="showPw ? 'text' : 'password'" autocomplete="new-password" class="w-full" />
          </UFormField>
          <UFormField label="Type it again">
            <UInput v-model="pw.confirm" :type="showPw ? 'text' : 'password'" autocomplete="new-password" class="w-full" />
          </UFormField>
        </div>
        <ul class="space-y-1 text-sm">
          <li v-for="r in pwRules" :key="r.text" class="flex items-center gap-2" :class="r.ok ? 'text-emerald-600' : 'text-stone-500'">
            <UIcon :name="r.ok ? 'i-lucide-circle-check' : 'i-lucide-circle'" class="size-4" /> {{ r.text }}
          </li>
        </ul>
        <div class="flex flex-wrap items-center gap-3">
          <UButton type="submit" icon="i-lucide-key-round" :loading="savingPw" :disabled="!pwValid">Save password</UButton>
          <UCheckbox v-model="showPw" label="Show password" />
        </div>
      </form>
    </template>
  </div>
</template>
