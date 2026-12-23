<script setup lang="ts">
import type { UserRole } from '~/composables/useAuth'

useSeoMeta({ title: 'Create your account | Kiraya', description: 'Sign up free to contact owners and post your flat, PG or room in Chandigarh Tricity.' })

const route = useRoute()
const nextPath = computed(() => (typeof route.query.next === 'string' && route.query.next.startsWith('/') ? route.query.next : '/dashboard'))
const hasBackend = useHasBackend()
const { user, init, signUp, verifySignupCode, resendSignupEmail, signInWithGoogle } = useAuth()
const toast = useToast()
const config = useRuntimeConfig()

const form = reactive({ name: '', email: '', password: '', role: '' as UserRole | '', phone: '' })
const showPassword = ref(false)
const loading = ref(false)
/** 'form' = fill in details, 'check-email' = enter the code from the email */
const stage = ref<'form' | 'check-email'>('form')
const code = ref('')
const resendIn = ref(0)
let timer: ReturnType<typeof setInterval> | undefined

// Show Google only when it's switched on in Supabase
const googleEnabled = ref(false)
onMounted(async () => {
  if (hasBackend) {
    $fetch<{ external?: { google?: boolean } }>(`${config.public.supabaseUrl}/auth/v1/settings`, { headers: { apikey: config.public.supabaseAnonKey as string } })
      .then((s) => { googleEnabled.value = s.external?.google === true })
      .catch(() => {})
  }
  await init()
  if (user.value) navigateTo(nextPath.value)
})
watch(user, (u) => {
  if (u) navigateTo(nextPath.value)
})
onBeforeUnmount(() => clearInterval(timer))

const rules = computed(() => [
  { ok: form.password.length >= 8, text: 'At least 8 characters' },
  { ok: /[A-Za-z]/.test(form.password) && /\d/.test(form.password), text: 'Letters and numbers' }
])
const phoneOk = computed(() => !form.phone || /^[6-9]\d{9}$/.test(form.phone.replace(/\D/g, '').slice(-10)))
const emailOk = computed(() => /^\S+@\S+\.\S+$/.test(form.email.trim()))
const canSubmit = computed(() => form.name.trim().length >= 2 && emailOk.value && rules.value.every(r => r.ok) && phoneOk.value)

function startResendTimer() {
  resendIn.value = 60
  clearInterval(timer)
  timer = setInterval(() => {
    resendIn.value--
    if (resendIn.value <= 0) clearInterval(timer)
  }, 1000)
}

async function submit() {
  if (!canSubmit.value) {
    toast.add({ title: 'Please complete the form', description: 'Check your name, email, password and mobile number.', color: 'warning' })
    return
  }
  loading.value = true
  try {
    const result = await signUp({ ...form, email: form.email.trim() }, nextPath.value)
    if (result === 'confirm') {
      stage.value = 'check-email'
      startResendTimer()
    }
  } catch (e) {
    toast.add({ title: 'Could not create your account', description: (e as Error).message, color: 'error' })
  } finally {
    loading.value = false
  }
}

async function confirmCode() {
  const token = code.value.replace(/\D/g, '')
  if (token.length < 6) {
    toast.add({ title: 'Enter the code from the email', color: 'warning' })
    return
  }
  loading.value = true
  try {
    await verifySignupCode(form.email.trim(), token)
    toast.add({ title: 'Welcome to Kiraya!', description: 'Your account is ready.', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Could not confirm', description: (e as Error).message, color: 'error' })
  } finally {
    loading.value = false
  }
}

async function resend() {
  try {
    await resendSignupEmail(form.email.trim(), nextPath.value)
    toast.add({ title: 'Email sent again', description: `Check ${form.email.trim()} (and the spam folder).`, color: 'success' })
    startResendTimer()
  } catch (e) {
    toast.add({ title: 'Could not send the email', description: (e as Error).message, color: 'error' })
  }
}

async function google() {
  loading.value = true
  try {
    await signInWithGoogle(nextPath.value)
  } catch (e) {
    toast.add({ title: 'Google sign up failed', description: (e as Error).message, color: 'error' })
    loading.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-md px-4 py-10 sm:py-12">
    <div class="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8 dark:border-stone-800 dark:bg-stone-900">
      <!-- Step 2: check your email -->
      <template v-if="stage === 'check-email'">
        <div class="mb-6 text-center">
          <span class="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-primary-700 text-white">
            <UIcon name="i-lucide-mail-check" class="size-6" />
          </span>
          <h1 class="text-2xl font-bold">Check your email</h1>
          <p class="mt-1 break-words text-sm text-stone-500">
            We sent an email to <strong class="break-all text-stone-700 dark:text-stone-200">{{ form.email }}</strong>.
            Enter the code from it, or tap the link in the email.
          </p>
        </div>
        <form class="space-y-3" @submit.prevent="confirmCode">
          <UFormField label="Code from the email">
            <UInput
              v-model="code"
              inputmode="numeric"
              autocomplete="one-time-code"
              placeholder="Code from the email"
              size="xl"
              :maxlength="12"
              class="w-full"
              :ui="{ base: 'text-center tracking-[0.4em] font-semibold placeholder:tracking-normal placeholder:font-normal' }"
            />
          </UFormField>
          <UButton type="submit" block size="lg" :loading="loading">Confirm and continue</UButton>
        </form>
        <div class="mt-4 space-y-1 text-center text-sm text-stone-500">
          <p>Didn't get it? Check the spam folder.</p>
          <UButton variant="link" color="neutral" :disabled="resendIn > 0" @click="resend">
            {{ resendIn > 0 ? `Send the email again in ${resendIn}s` : 'Send the email again' }}
          </UButton>
          <UButton variant="link" color="neutral" @click="stage = 'form'; code = ''">Use a different email</UButton>
        </div>
      </template>

      <!-- Step 1: the form -->
      <template v-else>
        <div class="mb-6 text-center">
          <span class="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-primary-700 text-white">
            <UIcon name="i-lucide-user-plus" class="size-6" />
          </span>
          <h1 class="text-2xl font-bold">Create your account</h1>
          <p class="text-sm text-stone-500">Free. Contact owners directly and post your property.</p>
        </div>

        <template v-if="hasBackend">
          <template v-if="googleEnabled">
            <UButton block size="lg" color="neutral" variant="outline" icon="i-simple-icons-google" :loading="loading" @click="google">
              Sign up with Google
            </UButton>
            <div class="my-5 flex items-center gap-3 text-xs text-stone-400">
              <span class="h-px flex-1 bg-stone-200 dark:bg-stone-700" /> or sign up with email <span class="h-px flex-1 bg-stone-200 dark:bg-stone-700" />
            </div>
          </template>

          <form class="space-y-4" @submit.prevent="submit">
            <UFormField label="Your name" required>
              <UInput v-model="form.name" autocomplete="name" :maxlength="80" size="lg" class="w-full" />
            </UFormField>
            <UFormField label="Email" required :error="form.email && !emailOk ? 'Enter a valid email address' : undefined">
              <UInput v-model="form.email" type="email" autocomplete="email" placeholder="you@example.com" size="lg" class="w-full" />
            </UFormField>
            <UFormField label="Password" required>
              <UInput
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="new-password"
                size="lg"
                class="w-full"
                :ui="{ trailing: 'pe-1' }"
              >
                <template #trailing>
                  <UButton
                    color="neutral" variant="link" size="sm"
                    :icon="showPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'"
                    :aria-label="showPassword ? 'Hide password' : 'Show password'"
                    @click="showPassword = !showPassword"
                  />
                </template>
              </UInput>
            </UFormField>
            <ul class="-mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
              <li v-for="r in rules" :key="r.text" class="flex items-center gap-1" :class="r.ok ? 'text-emerald-600' : 'text-stone-500'">
                <UIcon :name="r.ok ? 'i-lucide-circle-check' : 'i-lucide-circle'" class="size-3.5" /> {{ r.text }}
              </li>
            </ul>

            <div>
              <p class="mb-2 text-sm font-medium">I am a…</p>
              <div class="grid grid-cols-2 gap-2">
                <button
                  v-for="r in USER_ROLES"
                  :key="r.value"
                  type="button"
                  class="flex items-center gap-2 rounded-xl border-2 px-3 py-2.5 text-left text-sm font-medium transition"
                  :class="form.role === r.value ? 'border-primary-500 bg-primary-50 text-primary-800 dark:bg-primary-950/40 dark:text-primary-200' : 'border-stone-200 hover:border-stone-300 dark:border-stone-700'"
                  :aria-pressed="form.role === r.value"
                  @click="form.role = form.role === r.value ? '' : r.value"
                >
                  <UIcon :name="r.icon" class="size-5 shrink-0" />
                  <span class="min-w-0">{{ r.label }}</span>
                </button>
              </div>
            </div>

            <UFormField label="Mobile number" hint="Optional" :error="phoneOk ? undefined : 'Enter a 10-digit mobile number'">
              <UInput v-model="form.phone" type="tel" autocomplete="tel" placeholder="10-digit mobile" :maxlength="13" size="lg" class="w-full" />
            </UFormField>

            <UButton type="submit" block size="lg" :loading="loading" :disabled="!canSubmit">Create account</UButton>
          </form>
        </template>

        <div v-else class="space-y-3 text-center">
          <p class="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            Demo mode: accounts switch on once Supabase is connected. For now, try the app with a demo login.
          </p>
          <UButton to="/login" block size="lg">Continue in demo mode</UButton>
        </div>

        <p class="mt-6 text-center text-sm text-stone-600 dark:text-stone-300">
          Already have an account?
          <NuxtLink :to="{ path: '/login', query: route.query }" class="font-semibold text-primary hover:underline">Log in</NuxtLink>
        </p>
        <p class="mt-3 text-center text-xs text-stone-500">
          By signing up you agree to our <NuxtLink to="/terms" class="underline">terms</NuxtLink> and
          <NuxtLink to="/privacy" class="underline">privacy policy</NuxtLink>.
        </p>
      </template>
    </div>
  </div>
</template>
