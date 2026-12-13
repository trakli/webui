<template>
  <div ref="rootRef" class="t-avatar">
    <button
      class="t-avatar-button"
      :class="{ 't-avatar-button--space': showSpace }"
      :aria-label="t('Account menu')"
      :aria-expanded="isOpen"
      @click="toggle"
    >
      <img :src="imageUrl" :alt="t('Profile picture')" class="avatar-image" />
      <div v-if="showSpace && user" class="space-info">
        <span class="space-user">{{ user.first_name }}</span>
        <span class="space-name">
          <span class="space-tone" :class="`surface surface--${spaceAccent}`" />
          {{ space ? space.name : t('Personal') }}
        </span>
      </div>
      <div v-else-if="showName && userName" class="user-info">
        <span class="user-name-text">{{ userName }}</span>
      </div>
      <ChevronsUpDown v-if="showSpace" class="space-chevron" />
    </button>

    <Transition name="dropdown">
      <div v-if="isOpen" class="avatar-dropdown">
        <div v-if="user" class="dropdown-header">
          <img :src="imageUrl" :alt="t('Profile picture')" class="header-avatar" />
          <div class="header-info">
            <p class="header-name">{{ user.first_name }} {{ user.last_name }}</p>
            <p class="header-email">{{ user.email }}</p>
          </div>
        </div>
        <SpaceMenuSection v-if="showSpace" @done="close" />
        <div class="menu-list">
          <button class="menu-item" @click="goToSettings">
            <Settings class="menu-icon" />
            <span>{{ t('Settings') }}</span>
          </button>
          <button v-if="user?.is_admin" class="menu-item" @click="goToAdmin">
            <ShieldCheck class="menu-icon" />
            <span>{{ t('Admin') }}</span>
          </button>
          <button class="menu-item" @click="goToFeedback">
            <MessageSquare class="menu-icon" />
            <span>{{ t('Send feedback') }}</span>
          </button>
          <button class="menu-item menu-item--danger" @click="handleLogout">
            <LogOut class="menu-icon" />
            <span>{{ t('Logout') }}</span>
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router';
import { computed, onMounted } from 'vue';
import { Settings, LogOut, ShieldCheck, MessageSquare, ChevronsUpDown } from 'lucide-vue-next';
import SpaceMenuSection from '@/components/space/SpaceMenuSection.vue';
import { spaceTone } from '~/utils/activeSpace';
import { useAuth } from '@/composables/useAuth';
import { useDropdown } from '@/composables/useDropdown';

const { t } = useI18n();
const router = useRouter();
const { user, logout } = useAuth();

const props = defineProps({
  imageUrl: {
    type: String,
    required: true
  },
  userName: {
    type: String,
    default: ''
  },
  showName: {
    type: Boolean,
    default: false
  },
  showDropdown: {
    type: Boolean,
    default: true
  },
  showSpace: {
    type: Boolean,
    default: false
  }
});

const { space } = useActiveSpace();
const { load: loadSpaces } = useWorkspaces();
onMounted(() => {
  if (props.showSpace) loadSpaces().catch(() => {});
});
const spaceAccent = computed(() => (space.value ? spaceTone(space.value.id) : 'neutral'));

const { isOpen, rootRef, toggle, close } = useDropdown();

const goToSettings = () => {
  close();
  router.push('/settings');
};

const goToAdmin = () => {
  close();
  router.push('/admin');
};

const goToFeedback = () => {
  close();
  router.push('/feedback');
};

const handleLogout = async () => {
  close();
  await logout();
};
</script>

<style lang="scss" scoped>
@use '@/assets/scss/_variables.scss' as *;

.t-avatar {
  position: relative;
  display: inline-block;
}

.t-avatar-button {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  background-color: transparent;
  border: none;
  border-radius: $radius-md;
  padding: 0.25rem;
  cursor: pointer;
  transition: background-color 0.2s ease;

  &:hover {
    background-color: $bg-light;
  }

  .avatar-image {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    object-fit: cover;
    border: 1px solid $border-medium;
    box-shadow: 0 0 0 2px $bg-white;
    background-color: $bg-white;
  }

  .user-info {
    display: flex;
    align-items: center;
  }

  &--space {
    gap: 0.5rem;
    max-width: 15rem;
    padding: 0.25rem 0.5rem 0.25rem 0.25rem;
    border: 1px solid $border-color;
    border-radius: $radius-lg;
    background: $bg-white;
  }

  .space-info {
    display: flex;
    flex-direction: column;
    min-width: 0;
    text-align: start;
    line-height: 1.2;

    @media (max-width: $breakpoint-sm) {
      display: none;
    }
  }

  .space-user {
    font-size: $font-size-xs;
    color: $text-muted;
  }

  .space-name {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    overflow: hidden;
    font-size: $font-size-sm;
    font-weight: $font-semibold;
    color: $text-primary;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .space-tone {
    flex-shrink: 0;
    width: 8px;
    height: 8px;
    border-radius: $radius-sm;
    background: var(--surface-deep);
  }

  .space-chevron {
    flex-shrink: 0;
    width: 16px;
    height: 16px;
    color: $text-muted;

    @media (max-width: $breakpoint-sm) {
      display: none;
    }
  }

  .user-name-text {
    color: $text-primary;
    font-weight: $font-semibold;
    font-size: 1rem;
  }
}

.avatar-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  inset-inline-end: 0;
  width: 300px;
  background: $bg-white;
  border: 1px solid $border-color;
  border-radius: $radius-xl;
  box-shadow: $shadow-md;
  overflow: hidden;
  z-index: $z-index-dropdown;

  @media (max-width: $breakpoint-sm) {
    width: calc(100vw - 32px);
    inset-inline-end: -8px;
  }
}

.dropdown-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem;
  border-bottom: 1px solid $border-color;

  .header-avatar {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    object-fit: cover;
    flex-shrink: 0;
  }

  .header-info {
    min-width: 0;
    flex: 1;
  }

  .header-name {
    margin: 0;
    font-size: $font-size-sm;
    font-weight: $font-semibold;
    color: $text-primary;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .header-email {
    margin: 0;
    font-size: $font-size-xs;
    color: $text-muted;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.menu-list {
  padding: 0.25rem 0;
}

.menu-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: $font-size-sm;
  color: $text-primary;
  text-align: start;
  transition: background-color 0.2s;

  &:hover {
    background: $bg-gray;
  }

  .menu-icon {
    width: 18px;
    height: 18px;
    color: $text-secondary;
  }

  &--danger {
    color: $error-color;

    .menu-icon {
      color: $error-color;
    }

    &:hover {
      background: rgba(var(--color-error-rgb), 0.08);
    }
  }
}

.dropdown-enter-active,
.dropdown-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
