<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { ArrowLeft, Eye, EyeOff, Mail, RefreshCw, CircleAlert, Clock } from 'lucide-vue-next';
import LedgerLogo from '@/components/ledger/LedgerLogo.vue';
import AuthSocialLogin from '@/components/auth/AuthSocialLogin.vue';
import { useAuth } from '@/composables/useAuth';
import { usePasswordToggle } from '@/composables/usePasswordToggle';
import { CONFIGURATION_KEYS } from '@/utils/configurationKeys';
import {
  CODE_LENGTH,
  isCompleteCode,
  isValidEmail,
  needsSecondStep,
  normalizeCode,
  signInProblem,
  type SignInProblem
} from '@/utils/signIn';

definePageMeta({
  layout: 'auth',
  middleware: 'guest'
});

type Step = 'start' | 'code' | 'password';
type Busy = '' | 'email' | 'verify' | 'resend' | 'password';

const RESEND_SECONDS = 30;

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const { login, requestEmailCode, verifyEmailCode } = useAuth();
const sharedData = useSharedData();
const { setComplete: setOnboardingComplete } = useOnboardingStatus();
const { showPassword, togglePassword } = usePasswordToggle();

const step = ref<Step>(route.query.method === 'password' ? 'password' : 'start');
const email = ref('');
const password = ref('');
const code = ref('');
const busy = ref<Busy>('');
const problem = ref<{ type: SignInProblem | 'email' | 'social'; message: string } | null>(null);
const notice = ref('');
const cooldown = ref(0);
let timer: ReturnType<typeof setInterval> | undefined;

const startCooldown = () => {
  clearInterval(timer);
  cooldown.value = RESEND_SECONDS;
  timer = setInterval(() => {
    cooldown.value -= 1;
    if (cooldown.value <= 0) clearInterval(timer);
  }, 1000);
};

onBeforeUnmount(() => clearInterval(timer));

onMounted(() => {
  if (route.query.error) {
    problem.value = { type: 'social', message: t('The social login failed. Please try again.') };
  }
});

const messages = computed<Record<SignInProblem, string>>(() => ({
  invalid:
    step.value === 'code'
      ? t('That code is wrong or has expired. Check the latest email or send a new code.')
      : t('Invalid credentials. Please try again.'),
  'rate-limited': t('Too many tries. Wait a minute, then try again.'),
  network: t('Trakli could not be reached. Check your connection and try again.'),
  unavailable: t('Signing in with a code is not available right now. Use your password.'),
  other: t('Something went wrong. Please try again.')
}));

const fail = (error: unknown) => {
  const type = signInProblem(error);
  problem.value = { type, message: messages.value[type] };
};

const finish = async (response: { data?: unknown }) => {
  if (needsSecondStep(response?.data)) {
    problem.value = {
      type: 'other',
      message: t(
        'This account asks for a second sign-in step, which this page does not support yet.'
      )
    };
    return;
  }

  let isOnboardingComplete = false;
  let configs: Record<string, unknown> | null = null;
  try {
    configs = await sharedData.loadConfigurations();
    isOnboardingComplete = !!configs?.[CONFIGURATION_KEYS.ONBOARDING_COMPLETE];
    if (isOnboardingComplete) setOnboardingComplete();
  } catch (e) {
    console.warn('Failed to load onboarding config', e);
  }

  const pending = usePendingReturn().take(route.query.returnTo);
  if (pending) {
    router.push(pending);
  } else if (!isOnboardingComplete) {
    router.push('/onboarding');
  } else {
    const landingMode = configs?.[CONFIGURATION_KEYS.LANDING_MODE];
    router.push(landingMode === 'chat' ? '/home' : '/dashboard');
  }
};

const run = async (kind: Busy, task: () => Promise<void>) => {
  busy.value = kind;
  problem.value = null;
  try {
    await task();
  } catch (error) {
    fail(error);
  } finally {
    busy.value = '';
  }
};

const checkEmail = () => {
  if (isValidEmail(email.value)) return true;
  problem.value = { type: 'email', message: t('Enter a valid email address.') };
  return false;
};

const sendCode = () => {
  if (!checkEmail()) return;
  return run('email', async () => {
    await requestEmailCode(email.value.trim());
    code.value = '';
    notice.value = '';
    step.value = 'code';
    startCooldown();
  });
};

const resend = () =>
  run('resend', async () => {
    await requestEmailCode(email.value.trim());
    code.value = '';
    notice.value = t('We sent a new code. Codes from earlier emails no longer work.');
    startCooldown();
  });

const verify = () => {
  if (busy.value) return;
  if (!isCompleteCode(code.value)) {
    problem.value = { type: 'invalid', message: t('Enter all 6 digits.') };
    return;
  }
  return run('verify', async () => {
    await finish(await verifyEmailCode(email.value.trim(), normalizeCode(code.value)));
  });
};

const onCode = (event: Event) => {
  const value = normalizeCode((event.target as HTMLInputElement).value);
  code.value = value;
  (event.target as HTMLInputElement).value = value;
  if (value.length === CODE_LENGTH) verify();
};

const signInWithPassword = () => {
  if (!checkEmail()) return;
  return run('password', async () => {
    await finish(await login({ email: email.value.trim(), password: password.value }));
  });
};

const goTo = (next: Step) => {
  step.value = next;
  problem.value = null;
  notice.value = '';
  if (next === 'start') {
    clearInterval(timer);
    cooldown.value = 0;
  }
};

const heading = computed(
  () =>
    ({
      start: t('Sign in to Trakli'),
      code: t('Check your email'),
      password: t('Sign in with your password')
    })[step.value]
);
</script>

<template>
  <div class="signin" data-testid="sign-in">
    <NuxtLink to="/" class="signin-logo" aria-label="Trakli">
      <LedgerLogo />
    </NuxtLink>

    <button v-if="step !== 'start'" type="button" class="signin-back" @click="goTo('start')">
      <ArrowLeft />
      {{ t('Other ways to sign in') }}
    </button>

    <header class="signin-head">
      <h1>{{ heading }}</h1>
      <p v-if="step === 'start'">
        {{
          t(
            'New to Trakli? Continue the same way. Your account is created once you confirm your email.'
          )
        }}
      </p>
      <p v-else-if="step === 'code'">
        {{ t('Enter the 6-digit code we sent to') }} <strong>{{ email }}</strong
        >.
      </p>
      <p v-else>{{ t('For accounts that already have a password.') }}</p>
    </header>

    <p v-if="problem" class="signin-alert is-error" role="alert">
      <Clock v-if="problem.type === 'rate-limited'" />
      <CircleAlert v-else />
      <span>{{ problem.message }}</span>
    </p>
    <p v-else-if="notice" class="signin-alert is-info" role="status">
      <Mail />
      <span>{{ notice }}</span>
    </p>

    <template v-if="step === 'start'">
      <AuthSocialLogin mode="login" />
      <p class="signin-or">
        <span>{{ t('or') }}</span>
      </p>
      <form class="signin-form" novalidate @submit.prevent="sendCode">
        <label class="signin-field">
          <span>{{ t('Email') }}</span>
          <input
            v-model="email"
            type="email"
            name="email"
            autocomplete="email"
            placeholder="you@example.com"
            required
          />
        </label>
        <TButton
          type="submit"
          :loading="busy === 'email'"
          :text="t('Email me a code')"
          class="signin-submit"
        />
      </form>
      <button type="button" class="signin-link" @click="goTo('password')">
        {{ t('Use a password instead') }}
      </button>
    </template>

    <form v-else-if="step === 'code'" class="signin-form" novalidate @submit.prevent="verify">
      <label class="signin-field">
        <span>{{ t('Code') }}</span>
        <input
          :value="code"
          class="signin-code"
          type="text"
          name="code"
          inputmode="numeric"
          autocomplete="one-time-code"
          :maxlength="CODE_LENGTH"
          placeholder="000000"
          :aria-invalid="problem?.type === 'invalid'"
          :disabled="busy === 'verify'"
          autofocus
          @input="onCode"
        />
      </label>
      <TButton
        type="submit"
        :loading="busy === 'verify'"
        :text="t('Verify and continue')"
        class="signin-submit"
      />
      <div class="signin-row">
        <span class="signin-hint">
          {{
            cooldown > 0
              ? t('You can send a new code in {seconds} s', { seconds: cooldown })
              : t('No email? Check your spam folder first.')
          }}
        </span>
        <button
          type="button"
          class="signin-link"
          :disabled="cooldown > 0 || busy === 'resend'"
          @click="resend"
        >
          <RefreshCw />
          {{ t('Send a new code') }}
        </button>
      </div>
    </form>

    <form v-else class="signin-form" novalidate @submit.prevent="signInWithPassword">
      <label class="signin-field">
        <span>{{ t('Email') }}</span>
        <input v-model="email" type="email" name="email" autocomplete="email" required />
      </label>
      <label class="signin-field">
        <span>{{ t('Password') }}</span>
        <span class="password-input">
          <input
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            name="password"
            autocomplete="current-password"
            required
          />
          <button
            type="button"
            class="password-toggle"
            :aria-label="showPassword ? t('Hide password') : t('Show password')"
            @click="togglePassword"
          >
            <EyeOff v-if="showPassword" />
            <Eye v-else />
          </button>
        </span>
      </label>
      <TButton
        type="submit"
        :loading="busy === 'password'"
        :text="t('Sign in')"
        class="signin-submit"
      />
      <button type="button" class="signin-link" @click="goTo('start')">
        {{ t('Forgot it? Email me a code instead') }}
      </button>
    </form>

    <p class="signin-fine">
      {{ t('By continuing you accept the Trakli terms and privacy policy.') }}
    </p>
  </div>
</template>

<style lang="scss" scoped>
.signin {
  display: grid;
  gap: 1.25rem;
  width: 100%;
  max-width: 26rem;
  color: var(--ledger-ink, var(--color-text-primary));
}

.signin-logo {
  justify-self: start;

  :deep(.ledger-logo) {
    height: 26px;
  }
}

.signin-back,
.signin-link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  justify-self: start;
  padding: 0.25rem 0;
  border: 0;
  background: none;
  color: var(--ledger-brand-text, var(--color-primary));
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;

  &:disabled {
    color: var(--ledger-ink-3, var(--color-text-muted));
    cursor: default;
  }

  :deep(svg) {
    width: 15px;
    height: 15px;
  }
}

.signin-back {
  color: var(--ledger-ink-2, var(--color-text-secondary));
}

.signin-head {
  h1 {
    margin: 0;
    font-size: 1.6rem;
    font-weight: 700;
    letter-spacing: -0.01em;
  }

  p {
    margin: 0.35rem 0 0;
    color: var(--ledger-ink-2, var(--color-text-secondary));
    font-size: 0.9rem;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }
}

.signin-form {
  display: grid;
  gap: 1rem;
}

.signin-field {
  display: grid;
  gap: 0.4rem;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--ledger-ink-2, var(--color-text-secondary));

  input {
    width: 100%;
    padding: 0.7rem 0.8rem;
    border: 1px solid var(--ledger-line, var(--color-border));
    border-radius: var(--ledger-r-sm, 4px);
    background: var(--ledger-surface, var(--color-bg-white));
    color: var(--ledger-ink, var(--color-text-primary));
    font: inherit;
    font-size: 1rem;
    font-weight: 400;

    &:focus {
      outline: 2px solid var(--ledger-brand, var(--color-primary));
      outline-offset: -1px;
    }

    &[aria-invalid='true'] {
      border-color: var(--ledger-expense, var(--color-error));
    }
  }
}

.signin-code {
  font-family: var(--ledger-mono, monospace) !important;
  font-size: 1.4rem !important;
  letter-spacing: 0.5em;
  text-align: center;
}

.password-input {
  position: relative;
  display: block;

  input {
    padding-inline-end: 2.75rem;
  }
}

.password-toggle {
  position: absolute;
  top: 50%;
  inset-inline-end: 0.5rem;
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  padding: 0.25rem;
  border: 0;
  background: none;
  color: var(--ledger-ink-3, var(--color-text-muted));
  cursor: pointer;

  :deep(svg) {
    width: 18px;
    height: 18px;
  }
}

.signin-submit {
  width: 100%;
}

.signin-or {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  margin: 0;
  color: var(--ledger-ink-3, var(--color-text-muted));
  font-size: 0.75rem;

  &::before,
  &::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--ledger-line, var(--color-border));
  }
}

.signin-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
  justify-content: space-between;
}

.signin-hint,
.signin-fine {
  margin: 0;
  color: var(--ledger-ink-3, var(--color-text-muted));
  font-size: 0.78rem;
}

.signin-alert {
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
  margin: 0;
  padding: 0.75rem;
  border-radius: var(--ledger-r-sm, 4px);
  font-size: 0.875rem;

  :deep(svg) {
    flex: none;
    width: 16px;
    height: 16px;
    margin-top: 2px;
  }

  &.is-error {
    background: var(--ledger-expense-soft, rgba(220, 38, 38, 0.08));
    color: var(--ledger-expense, var(--color-error));
  }

  &.is-info {
    background: var(--ledger-brand-soft, var(--color-primary-light));
    color: var(--ledger-brand-text, var(--color-primary));
  }
}
</style>
